# Campus Helpdesk — Low-Level Design (LLD)

## 1. Backend Project Architecture (Layered Pattern)

The Express.js backend follows a strict **Controller-Service-Repository / Data-Access Layer** pattern to isolate concerns and enable automated unit testing.

```
server/
├── src/
│   ├── config/             # DB connection, Cloudinary, Nodemailer, env variables
│   │   ├── db.js
│   │   ├── cloudinary.js
│   │   ├── mailer.js
│   │   └── constants.js
│   ├── controllers/        # HTTP request/response handlers
│   │   ├── auth.controller.js
│   │   ├── ticket.controller.js
│   │   ├── staff.controller.js
│   │   ├── admin.controller.js
│   │   └── notification.controller.js
│   ├── services/           # Business logic & 3rd party integrations
│   │   ├── auth.service.js
│   │   ├── ticket.service.js
│   │   ├── routing.service.js
│   │   ├── notification.service.js
│   │   ├── email.service.js
│   │   └── report.service.js
│   ├── repositories/       # Direct SQL database queries
│   │   ├── user.repo.js
│   │   ├── ticket.repo.js
│   │   ├── department.repo.js
│   │   ├── category.repo.js
│   │   └── notification.repo.js
│   ├── middlewares/        # Express middleware pipeline
│   │   ├── auth.middleware.js       # JWT validation & user attachment
│   │   ├── role.middleware.js       # RBAC guards (student, staff, hod)
│   │   ├── rateLimiter.middleware.js# 5 tickets/student/day limiter
│   │   ├── upload.middleware.js     # Multer memory buffer
│   │   └── errorHandler.middleware.js # Centralized error catch
│   ├── cron/               # Scheduled background jobs
│   │   └── slaWatcher.job.js        # 48-Hour overdue monitor
│   ├── utils/              # Helper functions & validators
│   │   ├── token.util.js
│   │   ├── validation.schemas.js
│   │   └── csvExporter.util.js
│   ├── app.js              # Express app configuration
│   └── server.js           # Server entry point & listener
```

---

## 2. Core Service Components & Algorithms

### 2.1. Deterministic Ticket State Machine Engine
The state machine ensures only authorized actors can perform valid transitions:

```javascript
// State transition lookup table (mirrors server/src/services/ticket.service.js)
// Notes:
//  - ESCALATED is not a status: escalation is the `is_escalated` boolean +
//    `escalated_at` column (docs/05) set by the 48h SLA cron, so no status
//    transitions were needed for it.
//  - CLOSED is reopenable by student/HOD per docs/06 §4.5 (not terminal).
const ALLOWED_TRANSITIONS = {
  OPEN: {
    allowedRoles: ['staff', 'hod'],
    nextStates: ['ASSIGNED', 'IN_PROGRESS']
  },
  ASSIGNED: {
    allowedRoles: ['staff', 'hod'],
    nextStates: ['IN_PROGRESS', 'OPEN']
  },
  IN_PROGRESS: {
    allowedRoles: ['staff', 'hod'],
    nextStates: ['RESOLVED', 'ASSIGNED']
  },
  RESOLVED: {
    allowedRoles: ['student', 'hod'],
    nextStates: ['CLOSED', 'REOPENED']
  },
  REOPENED: {
    allowedRoles: ['staff', 'hod'],
    nextStates: ['IN_PROGRESS', 'ASSIGNED']
  },
  CLOSED: {
    allowedRoles: ['student', 'hod'], // reopenable, docs/06 §4.5
    nextStates: ['REOPENED']
  }
};
```

#### Transition Execution Logic:
```javascript
function validateStateTransition(currentStatus, targetStatus, userRole) {
  const transitionRules = ALLOWED_TRANSITIONS[currentStatus];
  if (!transitionRules) {
    throw new Error(`Invalid current status: ${currentStatus}`);
  }
  if (!transitionRules.nextStates.includes(targetStatus)) {
    throw new Error(`Illegal state transition from ${currentStatus} to ${targetStatus}`);
  }
  if (!transitionRules.allowedRoles.includes(userRole)) {
    throw new Error(`Role ${userRole} is not authorized to transition from ${currentStatus} to ${targetStatus}`);
  }
  return true;
}
```

---

### 2.2. Automated Category-to-Department Routing Service

```javascript
async function routeTicket(categoryId, isUrgentFlag) {
  // 1. Fetch category and linked default department
  const category = await categoryRepo.findById(categoryId);
  if (!category) {
    throw new Error('Invalid ticket category specified');
  }

  let assignedDepartmentId = category.department_id;
  let isEscalated = false;
  let priority = category.default_priority || 'MEDIUM';

  // 2. Urgent / Safety Special Rule
  if (category.name.toLowerCase().includes('safety') || isUrgentFlag) {
    priority = 'CRITICAL';
    isEscalated = true; // Instantly flag for HOD intervention
  }

  return {
    departmentId: assignedDepartmentId,
    priority,
    isEscalated
  };
}
```

---

### 2.3. 48-Hour SLA Breach & Alert Engine (Cron Job)

A background job running via `node-cron` executes every 30 minutes to evaluate SLA compliance.

```javascript
// Schedule: Every 30 minutes
cron.schedule('*/30 * * * *', async () => {
  console.log('[SLA Watcher] Scanning for breached tickets...');
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Select tickets pending in OPEN or ASSIGNED for >= 48 hours
    const query = `
      SELECT t.id, t.title, t.room, t.created_at, t.category_id, 
             u.full_name as student_name, u.email as student_email,
             d.name as department_name, d.id as department_id
      FROM tickets t
      JOIN users u ON t.student_id = u.id
      JOIN departments d ON t.department_id = d.id
      WHERE t.status IN ('OPEN', 'ASSIGNED')
        AND t.created_at <= NOW() - INTERVAL '48 HOURS'
        AND t.is_escalated = FALSE
      FOR UPDATE OF t SKIP LOCKED;
    `;

    const { rows: overdueTickets } = await client.query(query);

    for (const ticket of overdueTickets) {
      // 1. Mark ticket as escalated in DB
      await client.query(
        `UPDATE tickets SET is_escalated = TRUE, escalated_at = NOW() WHERE id = $1`,
        [ticket.id]
      );

      // 2. Insert notification for HOD and Department Staff
      await client.query(
        `INSERT INTO notifications (user_id, ticket_id, title, message, type)
         SELECT id, $1, 'SLA Breach: Ticket Overdue', 
                'Ticket #' || $1 || ' has remained unaddressed for over 48 hours in ' || $2,
                'ESCALATION'
         FROM users WHERE role = 'hod' OR (role = 'staff' AND department_id = $3)`,
        [ticket.id, ticket.department_name, ticket.department_id]
      );

      // 3. Dispatch alert email via Nodemailer
      await emailService.sendEscalationAlertEmail(ticket);
    }

    await client.query('COMMIT');
    console.log(`[SLA Watcher] Escalated ${overdueTickets.length} breached tickets.`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[SLA Watcher] Error executing SLA check:', error);
  } finally {
    client.release();
  }
});
```

---

### 2.4. Rate Limiting Middleware (5 Tickets/Student/Day)

To guard against spam, accidental duplicate taps, or malicious overload, ticket creation is strictly throttled to 5 per student within any rolling 24-hour calendar window.

```javascript
const checkTicketDailyLimit = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const query = `
      SELECT COUNT(*) as ticket_count 
      FROM tickets 
      WHERE student_id = $1 
        AND created_at >= CURRENT_DATE;
    `;
    const { rows } = await db.query(query, [studentId]);
    const count = parseInt(rows[0].ticket_count, 10);

    if (count >= 5) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Daily ticket limit reached (Max 5 tickets per student per day). Please contact support for urgent emergencies.'
        }
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};
```

---

### 2.5. Cloudinary Photo Upload Pipeline

When students attach an optional photo from their phone:
1. Multer processes the multipart/form-data into memory (`storage: multer.memoryStorage()`).
2. Mime-type verification ensures only `image/jpeg`, `image/png`, or `image/webp` are permitted.
3. Max file size: 5MB.
4. Stream buffer directly to Cloudinary folder `campus_helpdesk/tickets`.
5. Return the Cloudinary secure HTTPS URL to persist in the `tickets.photo_url` column.

```javascript
const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'campus_helpdesk/tickets',
        transformation: [
          { width: 1200, height: 1200, crop: 'limit' },
          { quality: 'auto:eco', fetch_format: 'auto' }
        ]
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    uploadStream.end(fileBuffer);
  });
};
```

---

### 2.6. Standard API Response Envelope

All API endpoints return predictable, unified JSON envelopes:

```json
// Successful Response
{
  "success": true,
  "data": { ... },
  "message": "Ticket created successfully"
}

// Error Response
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Ticket with ID 1042 was not found",
    "details": []
  }
}
```
