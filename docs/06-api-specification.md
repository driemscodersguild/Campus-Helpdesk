# Campus Helpdesk — REST API Specification

## 1. Overview & Conventions

- **Base URL:** `https://api.campushelpdesk.driems.edu.in/api/v1` (Production) / `http://localhost:5000/api/v1` (Local Development)
- **Data Format:** JSON (`Content-Type: application/json`), except photo uploads which use `multipart/form-data`.
- **Authentication:** Bearer Token via HTTP Header: `Authorization: Bearer <jwt_token>`
- **Standard Envelopes:**
  - Success: `{ "success": true, "data": { ... }, "message": "Optional message" }`
  - Error: `{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": [] } }`

### 1.1. Liveness Probe
- **Method / Route:** `GET /health` (outside the `/api/v1` prefix)
- **Access:** Public
- **Response (200 OK):** `{ "success": true, "data": { "status": "UP" }, "message": "Campus Helpdesk API is healthy" }`

Error codes are catalogued in **§8**.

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
- `429 Too Many Requests`: `RATE_LIMITED` — brute-force guard: max **10 attempts per IP per 15 minutes** (`express-rate-limit`, docs/08 §3.2).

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
- **Content-Type:** `multipart/form-data` **or** `application/json` (the photo field is optional; JSON bodies pass through the upload middleware untouched)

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
- `400 Bad Request`: Input validation failed (`VALIDATION_ERROR` with `details[]`), bad category (`INVALID_CATEGORY`), or malformed upload (`UPLOAD_ERROR`).
- `413 Payload Too Large`: `PHOTO_TOO_LARGE` — photo exceeds 5MB.
- `415 Unsupported Media Type`: `INVALID_FILE_TYPE` — non-image MIME **or** magic-byte sniff failure.
- `429 Too Many Requests`: `DAILY_LIMIT_REACHED` — `Daily ticket limit reached (5 tickets/day)`.
- `502 Bad Gateway`: `PHOTO_UPLOAD_FAILED` — Cloudinary upload failed (ticket not created).

---

### 4.2. List Student's Tickets
- **Method / Route:** `GET /tickets`
- **Access:** Protected (`student` only)
- **Query Parameters:**
  - `status`: Filter by status (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REOPENED`)
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 10, **max 50**)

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
        "isEscalated": false,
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
- **Description:** Fetches full ticket details, assigned technician, and the comment thread. Access is enforced by the service-level `getAccessibleTicket()` check (docs/08 §2.2) — a stranger receives `403`. *Note: there is no status-history table; the timeline is derived from `status`, timestamps, and comments.*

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
        "isInternal": false,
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
- **Response (201 Created):** Returns created comment object (includes `isInternal`; internal staff notes are hidden from students).

> Comments are optional on status updates: the `comment` field on `PATCH /tickets/:id/status` is 3–1000 chars and only written when provided.

---

### 4.5. Reopen a Resolved Ticket
- **Method / Route:** `POST /tickets/:id/reopen`
- **Access:** Protected (`student` owner only — staff/HOD receive `403`)
- **Description:** Allows student to reopen a ticket if the issue persists after being marked `RESOLVED` **or `CLOSED`**. Increments `reopen_count`, sets status to `REOPENED`, and triggers alerts.
- **Validation:** `reason` is required, **10–500 chars**.
- **Errors:** `403` (not owner), `409` (`ILLEGAL_TRANSITION` if the ticket is not `RESOLVED`/`CLOSED`), `400` (reason too short/long).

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
- **Description:** Returns all tickets belonging to the staff member's department. Staff are locked to their own department; **HOD sees campus-wide results** unless a `departmentId` filter is supplied.
- **Query Parameters:** `status` (e.g., `OPEN`, `ASSIGNED`, `IN_PROGRESS`), `assignedToMe=true|false`, `priority`, `departmentId` (HOD scoping)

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

#### Error Responses:
- `400 Bad Request`: `VALIDATION_ERROR` — status not in `ASSIGNED`/`IN_PROGRESS`/`RESOLVED`, or `comment` shorter than 3 chars.
- `403 Forbidden`: `TRANSITION_FORBIDDEN` — role not allowed to move out of the current state (e.g., staff trying to leave `RESOLVED`).
- `409 Conflict`: `ILLEGAL_TRANSITION` — target not in the allowed next states (e.g., `OPEN → RESOLVED`).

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
  - `Content-Type: text/csv; charset=utf-8`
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
- **Response (200 OK):** `{ "success": true, "data": null, "message": "Notification marked as read" }`

---

## 8. Error Codes Reference

All errors use the standard envelope: `{ "success": false, "error": { "code", "message", "details" } }`. Validation failures populate `details[]` with per-field issues.

| HTTP | `error.code` | Raised by |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Zod rejection (body/query/params) — `validate.middleware.js` |
| 400 | `INVALID_CATEGORY` | `routeTicket()` — category ID not found |
| 400 | `UPLOAD_ERROR` | Malformed multipart request |
| 401 | `UNAUTHORIZED` | `auth.middleware.js` — missing/malformed/expired/invalid JWT |
| 401 | `INVALID_CREDENTIALS` | `auth.service.js` — wrong password or unknown email |
| 403 | `FORBIDDEN` | `role.middleware.js` — wrong role for the route |
| 403 | `TICKET_ACCESS_DENIED` | `getAccessibleTicket()` — stranger accessing a ticket |
| 403 | `TRANSITION_FORBIDDEN` | State machine — role cannot perform the transition |
| 404 | `ROUTE_NOT_FOUND` | Unknown API route (app.js 404 handler) |
| 404 | `TICKET_NOT_FOUND` / `NOTIFICATION_NOT_FOUND` / `DEPARTMENT_NOT_FOUND` | Missing resource |
| 409 | `INVALID_STATUS` | Ticket's *current* status missing from the transition table |
| 409 | `ILLEGAL_TRANSITION` | State machine — target not in `nextStates` |
| 413 | `PHOTO_TOO_LARGE` | Photo > 5MB |
| 415 | `INVALID_FILE_TYPE` | Non-image MIME or magic-byte sniff failure |
| 429 | `DAILY_LIMIT_REACHED` | 5-tickets/student/day quota (`ticket.service.js`) |
| 429 | `RATE_LIMITED` | Login brute-force limiter (10/15min/IP) |
| 502 | `PHOTO_UPLOAD_FAILED` | Cloudinary upload failure |
| 503 | `TICKET_CODE_UNAVAILABLE` | Could not allocate a unique `TKT-YYYY-NNNN` code |
| 500 | `INTERNAL_SERVER_ERROR` | Unhandled exception (stack shown only in dev) |
