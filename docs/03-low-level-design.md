# Campus Helpdesk — Low-Level Design (LLD)

## 1. Backend Project Architecture (Layered Pattern)

The Express.js backend follows a strict **Controller-Service-Repository / Data-Access Layer** pattern to isolate concerns and enable automated unit testing.

```
server/
├── server.js             # Server entry point & listener (starts/stops SLA watcher)
├── eslint.config.js      # ESLint v9 flat config (CI gate, docs/09 §4)
├── .env.example
├── src/
│   ├── config/             # DB connection, Cloudinary, Nodemailer, env variables
│   │   ├── db.js
│   │   ├── cloudinary.js
│   │   ├── mailer.js
│   │   └── constants.js
│   ├── routes/             # Express routers (mounted under /api/v1 in app.js)
│   │   ├── auth.routes.js
│   │   ├── category.routes.js
│   │   ├── ticket.routes.js
│   │   ├── staff.routes.js
│   │   ├── admin.routes.js
│   │   ├── report.routes.js
│   │   └── notification.routes.js
│   ├── controllers/        # HTTP request/response handlers
│   │   ├── auth.controller.js
│   │   ├── ticket.controller.js
│   │   ├── staff.controller.js
│   │   ├── admin.controller.js
│   │   ├── category.controller.js
│   │   ├── notification.controller.js
│   │   └── report.controller.js
│   ├── services/           # Business logic & 3rd party integrations
│   │   ├── auth.service.js
│   │   ├── ticket.service.js
│   │   ├── routing.service.js
│   │   ├── notification.service.js
│   │   └── email.service.js
│   ├── repositories/       # Direct SQL database queries
│   │   ├── user.repo.js
│   │   ├── ticket.repo.js
│   │   ├── department.repo.js
│   │   ├── category.repo.js
│   │   ├── notification.repo.js
│   │   └── report.repo.js
│   ├── middlewares/        # Express middleware pipeline
│   │   ├── auth.middleware.js       # JWT validation & user attachment
│   │   ├── role.middleware.js       # RBAC guards (student, staff, hod)
│   │   ├── validate.middleware.js   # Zod schema validation (body/query/params)
│   │   ├── loginRateLimiter.middleware.js # 10 logins/15min/IP on POST /auth/login
│   │   ├── upload.middleware.js     # Multer memory buffer + magic-byte sniff
│   │   └── errorHandler.middleware.js # Centralized error catch
│   ├── cron/               # Scheduled background jobs
│   │   └── slaWatcher.job.js        # 48-Hour overdue monitor
│   ├── db/                 # Schema, seed, and migration runner
│   │   ├── schema.sql
│   │   ├── seed.sql
│   │   └── migrate.js
│   ├── utils/              # Helper functions & validators
│   │   ├── token.util.js
│   │   ├── response.util.js
│   │   ├── validation.schemas.js
│   │   └── csvExporter.util.js
│   └── app.js              # Express app configuration (routes, helmet, CORS)
```

> Note: the 5-tickets/student/day limit is **not** a middleware — it is a service-level check inside `services/ticket.service.js` (see §2.4).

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
function validateTransition(currentStatus, targetStatus, userRole) {
  const rules = ALLOWED_TRANSITIONS[currentStatus];
  if (!rules) {
    // 409 ILLEGAL_TRANSITION (typed error with status/code, not a bare Error)
    throw httpError(409, 'ILLEGAL_TRANSITION', `Invalid current status: ${currentStatus}`);
  }
  if (!rules.nextStates.includes(targetStatus)) {
    throw httpError(409, 'ILLEGAL_TRANSITION',
      `Illegal state transition from ${currentStatus} to ${targetStatus}`);
  }
  if (!rules.allowedRoles.includes(userRole)) {
    throw httpError(403, 'TRANSITION_FORBIDDEN',
      `Role ${userRole} is not authorized to transition from ${currentStatus}`);
  }
  return true;
}
```

---

### 2.2. Automated Category-to-Department Routing Service

```javascript
const SAFETY_KEYWORDS = ['safety', 'fire', 'emergency'];

async function routeTicket(categoryId) {
  // 1. Fetch category and linked default department (with dept name & email)
  const category = await categoryRepo.findById(categoryId);
  if (!category) {
    const err = new Error('Invalid ticket category specified');
    err.status = 400;          // 400 INVALID_CATEGORY (not a bare Error)
    err.code = 'INVALID_CATEGORY';
    throw err;
  }

  // 2. Safety Special Rule: keyword match against category AND department name
  const haystack = `${category.name} ${category.department_name}`.toLowerCase();
  const isSafety = SAFETY_KEYWORDS.some((kw) => haystack.includes(kw));

  return {
    departmentId: category.department_id,
    departmentName: category.department_name,
    departmentEmail: category.department_email, // used for queue email + SLA alerts
    priority: isSafety ? 'CRITICAL' : category.default_priority || 'MEDIUM',
    isEscalated: isSafety // instantly flag for HOD intervention
  };
}
```

---

### 2.3. 48-Hour SLA Breach & Alert Engine (Cron Job)

A background job running via `node-cron` executes every 30 minutes to evaluate SLA compliance — plus an **immediate catch-up sweep at boot** so a restart never leaves a breach unswept.

```javascript
// Schedule: catch-up sweep at boot, then every 30 minutes
function start() {
  sweep(); // immediate catch-up run
  task = cron.schedule('*/30 * * * *', () => sweep());
}

async function sweep() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Select tickets pending in OPEN or ASSIGNED for >= 48 hours.
    // SKIP LOCKED lets concurrent sweeps (multi-instance) claim different rows.
    const { rows: overdue } = await client.query(
      `SELECT t.id, t.ticket_code, t.title, t.status, t.priority, t.room,
              t.department_id, d.name AS department_name, d.email AS department_email,
              ROUND(EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 3600, 1) AS hours_pending
         FROM tickets t
         JOIN departments d ON d.id = t.department_id
        WHERE t.status IN ('OPEN', 'ASSIGNED')
          AND t.created_at <= NOW() - INTERVAL '48 hours'
          AND t.is_escalated = FALSE
        FOR UPDATE OF t SKIP LOCKED`
    );

    for (const t of overdue) {
      // 1. Mark ticket as escalated in DB (status is unchanged)
      await client.query(
        `UPDATE tickets SET is_escalated = TRUE, escalated_at = NOW(), updated_at = NOW()
          WHERE id = $1`, [t.id]
      );

      // 2. In-app notification for HOD AND the ticket's department staff
      await client.query(
        `INSERT INTO notifications (user_id, ticket_id, title, message, type)
         SELECT id, $1, 'SLA Breach: Ticket Overdue',
                'Ticket ' || $2 || ' has remained unaddressed for over 48 hours in ' || $3,
                'ESCALATION'
           FROM users
          WHERE role = 'hod' OR (role = 'staff' AND department_id = $4)`,
        [t.id, t.ticket_code, t.department_name, t.department_id]
      );

      // 3. Fire-and-forget alert email to every HOD + the department address
      const { rows: hods } = await client.query(
        `SELECT email FROM users WHERE role = 'hod'`
      );
      emailService.slaBreach(
        [...hods.map((h) => h.email), t.department_email].filter(Boolean),
        t,
        t.hours_pending
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

---

### 2.4. Daily Ticket Quota & Login Rate Limiting

**Ticket quota (5/student/day):** To guard against spam, accidental duplicate taps, or malicious overload, ticket creation is strictly throttled to **`DAILY_TICKET_LIMIT` (default 5) per student per calendar day (since local midnight — not a rolling 24h window)**. This is a **service-level check** inside `services/ticket.service.js`, not middleware; it runs after Zod validation and before any upload/insert:

```javascript
async function create(studentId, input, file) {
  const usedToday = await ticketRepo.countCreatedAfter(studentId, startOfToday());
  if (usedToday >= DAILY_TICKET_LIMIT) {
    const err = new Error(`Daily ticket limit reached (${DAILY_TICKET_LIMIT} tickets/day)`);
    err.status = 429;
    err.code = 'DAILY_LIMIT_REACHED';
    throw err;
  }
  // ... auto-routing → photo upload → insert (docs/06 §4.1)
}
```

- The count query is `SELECT COUNT(*) FROM tickets WHERE student_id = $1 AND created_at >= $2` with `$2` = a JS midnight timestamp (avoids DB-server timezone drift from `CURRENT_DATE`), backed by the `(student_id, created_at)` index.

**Login brute-force limiter (separate):** `middlewares/loginRateLimiter.middleware.js` wraps `POST /api/v1/auth/login` with `express-rate-limit`: **10 attempts per IP per 15 minutes** → `429 RATE_LIMITED` (docs/08 §3.2).

---

### 2.5. Cloudinary Photo Upload Pipeline

When students attach an optional photo from their phone (form field name **`photo`**):
1. Multer processes the multipart/form-data into memory (`storage: multer.memoryStorage()`); **non-multipart JSON requests pass through untouched**.
2. Mime-type verification ensures only `image/jpeg`, `image/png`, or `image/webp` are permitted → otherwise `415 INVALID_FILE_TYPE`.
3. **Magic-byte content sniff:** the buffer's first bytes must match a real JPEG/PNG/WebP signature → otherwise `415 INVALID_FILE_TYPE`.
4. Max file size: 5MB → `413 PHOTO_TOO_LARGE`.
5. Stream buffer directly to Cloudinary folder `campus-helpdesk/tickets` (hyphen) via `uploadImage(buffer)`; a failure aborts before any DB row exists → `502 PHOTO_UPLOAD_FAILED`.
6. Return the Cloudinary secure HTTPS URL to persist in the `tickets.photo_url` column.

```javascript
// server/src/config/cloudinary.js — note: no transformations are applied yet
const uploadImage = (buffer, folder = 'campus-helpdesk/tickets') =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    uploadStream.end(buffer);
  });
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
