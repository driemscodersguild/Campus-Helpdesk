# Campus Helpdesk — REST API Specification

## 1. Overview & Conventions

- **Base URL:** `https://api.campushelpdesk.driems.edu.in/api/v1` (Production) / `http://localhost:5000/api/v1` (Local Development)
- **Data Format:** JSON (`Content-Type: application/json`), except photo uploads which use `multipart/form-data`.
- **Authentication:** Bearer Token via HTTP Header: `Authorization: Bearer <jwt_token>`
- **Standard Envelopes:**
  - Success: `{ "success": true, "data": { ... }, "message": "Optional message" }`
  - Error: `{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": [] } }`

---

## 2. Authentication Endpoints

### 2.1. Login User
- **Method / Route:** `POST /auth/login`
- **Access:** Public
- **Description:** Authenticates student, staff, or HOD and returns a signed JWT token containing their user ID and role.

#### Request Body:
```json
{
  "email": "aman.student@driems.edu.in",
  "password": "Driems@2026"
}
```

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 5,
      "fullName": "Aman Verma",
      "email": "aman.student@driems.edu.in",
      "role": "student",
      "departmentId": null
    }
  },
  "message": "Login successful"
}
```

#### Error Responses:
- `400 Bad Request`: Validation failure (missing email/password).
- `401 Unauthorized`: Invalid credentials.

---

### 2.2. Get Current Authenticated Profile
- **Method / Route:** `GET /auth/me`
- **Access:** Protected (`student`, `staff`, `hod`)
- **Headers:** `Authorization: Bearer <token>`
- **Response (200 OK):** Returns current user details and department info if applicable.

---

## 3. Metadata Endpoints

### 3.1. List Ticket Categories
- **Method / Route:** `GET /categories`
- **Access:** Public or Authenticated
- **Description:** Returns all active ticket categories with their assigned department for the ticket creation dropdown.

#### Response (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Projector / AV System Malfunction",
      "departmentId": 2,
      "departmentName": "IT Department",
      "defaultPriority": "HIGH"
    },
    {
      "id": 5,
      "name": "Classroom AC / Cooling Failure",
      "departmentId": 1,
      "departmentName": "Maintenance",
      "defaultPriority": "MEDIUM"
    }
  ]
}
```

---

## 4. Student Ticket Endpoints

### 4.1. Create a New Ticket
- **Method / Route:** `POST /tickets`
- **Access:** Protected (`student` only)
- **Rate Limit:** **Max 5 tickets per student per calendar day**
- **Content-Type:** `multipart/form-data`

#### Request Payload:
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `title` | String (5 - 150 chars) | Yes | Concise issue summary (e.g., "Projector lamp blown") |
| `description` | String (10 - 2000 chars) | Yes | Specific description of the fault |
| `room` | String (2 - 50 chars) | Yes | Location (e.g., "Lab 302, CS Block") |
| `categoryId` | Integer | Yes | Selected category ID |
| `photo` | File (Binary Image) | No | Optional JPEG/PNG/WebP photo (Max 5MB) |

#### Response (201 Created):
```json
{
  "success": true,
  "data": {
    "ticketId": 1042,
    "ticketCode": "TKT-2026-1042",
    "title": "Projector lamp blown",
    "status": "OPEN",
    "priority": "HIGH",
    "departmentName": "IT Department",
    "room": "Lab 302, CS Block",
    "photoUrl": "https://res.cloudinary.com/driems/image/upload/v12345/campus_helpdesk/tkt1042.webp",
    "createdAt": "2026-11-28T10:30:00.000Z"
  },
  "message": "Ticket created and dispatched to IT Department queue."
}
```

#### Error Responses:
- `400 Bad Request`: Input validation failed.
- `429 Too Many Requests`: `Daily ticket limit reached (5 tickets/day)`.

---

### 4.2. List Student's Tickets
- **Method / Route:** `GET /tickets`
- **Access:** Protected (`student` only)
- **Query Parameters:**
  - `status`: Filter by status (`OPEN`, `IN_PROGRESS`, etc.)
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 10)

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "tickets": [
      {
        "id": 1042,
        "ticketCode": "TKT-2026-1042",
        "title": "Projector lamp blown",
        "room": "Lab 302, CS Block",
        "status": "OPEN",
        "priority": "HIGH",
        "departmentName": "IT Department",
        "createdAt": "2026-11-28T10:30:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
  }
}
```

---

### 4.3. Get Ticket Details by ID
- **Method / Route:** `GET /tickets/:id`
- **Access:** Protected (Student owner, Department Staff, or HOD)
- **Description:** Fetches full ticket timeline, status history, assigned technician, and comments.

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "id": 1042,
    "ticketCode": "TKT-2026-1042",
    "title": "Projector lamp blown",
    "description": "The lamp fails to turn on during lectures. Status light flashes orange.",
    "room": "Lab 302, CS Block",
    "photoUrl": "https://res.cloudinary.com/driems/image/upload/v12345/campus_helpdesk/tkt1042.webp",
    "status": "IN_PROGRESS",
    "priority": "HIGH",
    "isEscalated": false,
    "reopenCount": 0,
    "department": { "id": 2, "name": "IT Department" },
    "student": { "id": 5, "fullName": "Aman Verma" },
    "assignedStaff": { "id": 2, "fullName": "Ramesh Kumar (Tech)" },
    "createdAt": "2026-11-28T10:30:00.000Z",
    "updatedAt": "2026-11-28T11:15:00.000Z",
    "comments": [
      {
        "id": 101,
        "authorName": "Ramesh Kumar (Tech)",
        "authorRole": "staff",
        "comment": "Replacement lamp fetched from IT store. Visiting Lab 302 at 2:00 PM.",
        "createdAt": "2026-11-28T11:15:00.000Z"
      }
    ]
  }
}
```

---

### 4.4. Post a Comment on a Ticket
- **Method / Route:** `POST /tickets/:id/comments`
- **Access:** Protected (Student owner, Staff, or HOD)
- **Request Body:**
```json
{
  "comment": "Technician has arrived and is replacing the bulb now."
}
```
- **Response (201 Created):** Returns created comment object.

---

### 4.5. Reopen a Resolved Ticket
- **Method / Route:** `POST /tickets/:id/reopen`
- **Access:** Protected (`student` owner only)
- **Description:** Allows student to reopen a ticket if the issue persists after being marked `RESOLVED`. Increments `reopen_count` and triggers alerts.

#### Request Body:
```json
{
  "reason": "The projector worked for 10 minutes but shutdown again with an overheating warning."
}
```

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "ticketId": 1042,
    "status": "REOPENED",
    "reopenCount": 1
  },
  "message": "Ticket reopened. Assigned technician and HOD have been alerted."
}
```

---

## 5. Staff & Department Endpoints

### 5.1. Get Department Ticket Queue
- **Method / Route:** `GET /staff/tickets`
- **Access:** Protected (`staff`, `hod`)
- **Description:** Returns all tickets belonging to the staff member's department.
- **Query Parameters:** `status` (e.g., `OPEN`, `ASSIGNED`, `IN_PROGRESS`), `assignedToMe=true|false`, `priority`

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "departmentName": "IT Department",
    "tickets": [
      {
        "id": 1042,
        "ticketCode": "TKT-2026-1042",
        "title": "Projector lamp blown",
        "room": "Lab 302, CS Block",
        "status": "OPEN",
        "priority": "HIGH",
        "isEscalated": false,
        "hoursOpen": 4.5,
        "studentName": "Aman Verma",
        "createdAt": "2026-11-28T10:30:00.000Z"
      }
    ]
  }
}
```

---

### 5.2. Update Ticket Status & Assignee
- **Method / Route:** `PATCH /tickets/:id/status`
- **Access:** Protected (`staff`, `hod`)
- **Description:** Claim ticket or move status (`ASSIGNED`, `IN_PROGRESS`, `RESOLVED`). Automatically fires email notification to student.

#### Request Body:
```json
{
  "status": "RESOLVED",
  "comment": "Replaced bulb with original Sony OEM unit. Tested 1080p projection for 30 minutes successfully."
}
```

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "ticketId": 1042,
    "status": "RESOLVED",
    "resolvedAt": "2026-11-28T14:45:00.000Z"
  },
  "message": "Status updated to RESOLVED and student notified via email."
}
```

---

## 6. HOD & Admin Endpoints

### 6.1. Get Campus-Wide Tickets (HOD Dashboard)
- **Method / Route:** `GET /admin/tickets`
- **Access:** Protected (`hod` only)
- **Description:** Aggregates campus-wide tickets, overdue tickets (> 48h in `OPEN`/`ASSIGNED`), and SLA breaches.
- **Query Parameters:** `departmentId`, `status`, `isOverdue=true|false`

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalOpen": 28,
      "totalAssigned": 14,
      "totalInProgress": 19,
      "totalResolved": 142,
      "totalOverdue": 3
    },
    "overdueTickets": [
      {
        "id": 984,
        "ticketCode": "TKT-2026-0984",
        "title": "Restroom pipe burst",
        "departmentName": "Maintenance",
        "room": "2nd Floor Main Block",
        "status": "OPEN",
        "hoursPending": 54.2,
        "isEscalated": true
      }
    ],
    "tickets": [ ... ]
  }
}
```

---

### 6.2. Monthly Performance Report (HOD)
Two routes (JSON for dashboards, CSV for download):

**JSON aggregation**
- **Method / Route:** `GET /admin/reports/monthly`
- **Access:** Protected (`hod` only)
- **Query Parameters:** `year=2026`, `month=11` (default: current period)
- **Response Body (200 OK):** `{ period, summary: { total, counts, avgResolutionHours, slaBreached, slaBreachPct }, departments: [{ departmentName, total, resolved, avgResolutionHours, slaBreached }] }`

**CSV download**
- **Method / Route:** `GET /admin/reports/monthly/csv`
- **Access:** Protected (`hod` only)
- **Query Parameters:** `year=2026`, `month=11`
- **Response Headers:**
  - `Content-Type: text/csv`
  - `Content-Disposition: attachment; filename="DRIEMS_Helpdesk_Report_2026_11.csv"`
- **Response Body:** Formatted CSV payload containing ticket codes, creation dates, departments, resolution durations, and SLA breach markers.

---

## 7. Notification Endpoints

### 7.1. Get User Notifications
- **Method / Route:** `GET /notifications`
- **Access:** Protected (`student`, `staff`, `hod`)
- **Query Parameters:** `unreadOnly=true|false`, `limit=20`

#### Response (200 OK):
```json
{
  "success": true,
  "data": {
    "unreadCount": 1,
    "notifications": [
      {
        "id": 401,
        "ticketId": 1042,
        "title": "Ticket Status Updated",
        "message": "Your ticket TKT-2026-1042 has been marked IN_PROGRESS by Ramesh Kumar.",
        "type": "STATUS_CHANGE",
        "isRead": false,
        "createdAt": "2026-11-28T11:15:00.000Z"
      }
    ]
  }
}
```

### 7.2. Mark Notification as Read
- **Method / Route:** `PATCH /notifications/:id/read`
- **Access:** Protected
- **Response (200 OK):** `{ "success": true, "message": "Notification marked as read" }`
