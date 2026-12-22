# Campus Helpdesk — High-Level Design (HLD)

## 1. System Overview & Context

The **Campus Helpdesk** platform is a 3-tier distributed web application architected to manage the complete life-cycle of campus infrastructure, IT, academic, and safety issues for DRIEMS.

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Mobile & Desktop)"]
        StudentDevice["Student Mobile PWA\n(Android / iOS / Browser)"]
        StaffDevice["Staff / Technician Web Portal\n(Desktop / Tablet)"]
        HODDevice["HOD / Admin Analytics Portal\n(Desktop / Tablet)"]
    end

    subgraph CDN_Edge["Edge / Hosting"]
        VercelNetlify["Vercel / Netlify\n(Static PWA Hosting & CDN)"]
    end

    subgraph BackendGateway["Application Server Layer (Render / Railway)"]
        ExpressApp["Express.js Core REST API\n- Auth & RBAC Middleware\n- Ticket Router Engine\n- Rate Limiting Engine\n- SLA Cron Scheduler"]
    end

    subgraph StorageLayer["Data & Persistence Layer"]
        PostgresDB[("PostgreSQL Database\n- Users & Roles\n- Tickets & Comments\n- Categories & Depts\n- Notifications")]
    end

    subgraph ExternalServices["External Cloud Services"]
        Cloudinary["Cloudinary CDN\n(Image Uploads — HTTPS)"]
        GmailSMTP["Google Gmail SMTP / Nodemailer\n(Transactional Email Notifications)"]
    end

    StudentDevice -->|HTTPS / PWA| VercelNetlify
    StaffDevice -->|HTTPS / Web| VercelNetlify
    HODDevice -->|HTTPS / Web| VercelNetlify

    StudentDevice -->|REST API Requests / JWT| ExpressApp
    StaffDevice -->|REST API Requests / JWT| ExpressApp
    HODDevice -->|REST API Requests / JWT| ExpressApp

    ExpressApp -->|Queries / Mutations| PostgresDB
    ExpressApp -->|Direct Image Stream| Cloudinary
    ExpressApp -->|SMTP / TLS| GmailSMTP
```

---

## 2. End-to-End Issue Resolution Workflow

The lifecycle of an issue follows a structured sequence from submission to resolution:

```mermaid
sequenceDiagram
    autonumber
    actor S as DRIEMS Student
    participant API as Express API Server
    participant DB as PostgreSQL DB
    participant CDN as Cloudinary
    participant Mail as Nodemailer / SMTP
    actor Staff as Department Staff
    actor HOD as Head of Department

    S->>API: POST /tickets (Title, Desc, Room, CategoryID, Photo)
    API->>API: Validate Rate Limit (<= 5/day) & Inputs
    opt Photo Attached
        API->>CDN: Upload Image Buffer
        CDN-->>API: Return Secure Image URL
    end
    API->>DB: Fetch Department for CategoryID
    API->>DB: Insert Ticket (Status: OPEN, AssignedDeptId)
    API->>DB: Insert In-App Notification (HOD & Dept Staff)
    API->>Mail: Dispatch "Ticket Received" confirmation email to Student
    API->>Mail: Dispatch "New Ticket Assigned" email to Department queue
    API-->>S: Return Ticket ID (e.g., #TKT-1042)

    Staff->>API: GET /staff/tickets (Filtered by Staff Department)
    API->>DB: Query tickets WHERE department_id = staff.dept_id
    API-->>Staff: Return ticket queue

    Staff->>API: PATCH /tickets/:id/status (ASSIGNED to self / IN_PROGRESS)
    API->>DB: Update Ticket status, assigned_staff_id, updated_at
    API->>DB: Insert Optional Comment & In-App Notification (Student)
    API->>Mail: Dispatch "Ticket Status Update" email to Student

    Staff->>API: PATCH /tickets/:id/status (RESOLVED with resolution note)
    API->>DB: Update status = RESOLVED, resolved_at = NOW()
    API->>Mail: Dispatch "Issue Resolved" email to Student

    alt Issue persists
        S->>API: POST /tickets/:id/reopen (Reason, 10-500 chars)
        API->>DB: Update status = REOPENED, bump reopen_count
        API->>DB: In-App Notification to HOD & Dept Staff
        API->>Mail: Alert Assigned Staff & HOD
    else Student satisfied
        Note over S,DB: Ticket stays RESOLVED.\n(CLOSED exists in the state machine but has no\nAPI path yet — PATCH /:id/status accepts only\nASSIGNED / IN_PROGRESS / RESOLVED. Known gap.)
    end
```

---

## 3. Ticket State Machine

A ticket moves strictly according to the defined deterministic state machine (mirrors `ALLOWED_TRANSITIONS` in `server/src/services/ticket.service.js`):

```mermaid
stateDiagram-v2
    [*] --> OPEN: Student creates ticket

    OPEN --> ASSIGNED: Staff claims ticket
    OPEN --> IN_PROGRESS: Staff starts work directly

    ASSIGNED --> IN_PROGRESS: Technician begins investigation/repair
    ASSIGNED --> OPEN: Staff releases claim

    IN_PROGRESS --> RESOLVED: Problem fixed
    IN_PROGRESS --> ASSIGNED: Paused / reassigned

    RESOLVED --> CLOSED: Student confirms or HOD closes
    RESOLVED --> REOPENED: Student reports problem persists

    REOPENED --> IN_PROGRESS: Technician resumes resolution
    REOPENED --> ASSIGNED: Technician re-claims

    CLOSED --> REOPENED: Student re-reports issue
```

> **Escalation is a flag, not a status.** There is no `ESCALATED` state in the `ticket_status` enum. The 48-hour SLA cron (and safety-category creation) sets `is_escalated = TRUE` + `escalated_at` while the ticket keeps its current status; only `OPEN`/`ASSIGNED` tickets are eligible for SLA escalation.

### State Definitions & Rules
| State | Description | Who Can Transition Out | Allowed Next States |
| :--- | :--- | :--- | :--- |
| **OPEN** | Newly submitted ticket waiting in department queue | Staff, HOD | `ASSIGNED`, `IN_PROGRESS` |
| **ASSIGNED** | Claimed by a staff member or assigned by supervisor | Staff, HOD | `IN_PROGRESS`, `OPEN` |
| **IN_PROGRESS**| Work actively taking place (parts ordered, technician on site) | Staff, HOD | `RESOLVED`, `ASSIGNED` |
| **RESOLVED** | Problem addressed; awaiting student confirmation | Student, HOD | `CLOSED`, `REOPENED` |
| **REOPENED** | Fix was unsatisfactory; student re-flagged the issue | Staff, HOD | `IN_PROGRESS`, `ASSIGNED` |
| **CLOSED** | Successfully finished and verified | Student, HOD | `REOPENED` (reopenable — not terminal) |

**Known gap:** `RESOLVED → CLOSED` is legal in the state machine, but `PATCH /tickets/:id/status` currently only accepts `ASSIGNED` / `IN_PROGRESS` / `RESOLVED` and is restricted to `staff`/`hod` — so no API path can set `CLOSED` today. Tickets currently end at `RESOLVED` (or loop through `REOPENED`). The student "Confirm Fixed" UI (docs/07) needs a dedicated endpoint.

---

## 4. Automated Department Routing Matrix

Tickets are automatically bound to department queues upon creation: `routing.service.js` looks up the selected category's own `department_id` (seed data: 5 departments, 15 categories — see docs/05 §4) and takes the category's `default_priority`:

| Department | Seeded Categories (default priority) | Escalation Protocol |
| :--- | :--- | :--- |
| **Maintenance** | Classroom AC / Cooling Failure (MEDIUM), Ceiling Fan / Tube Light (MEDIUM), Restroom Tap Leaking (MEDIUM), Door Lock / Window Glass (LOW), Desk / Bench Broken (LOW), Water Cooler Filter (MEDIUM) | Normal (48h breach alerts HOD) |
| **IT Department** | Projector / AV Malfunction (HIGH), Campus Wi-Fi Down (HIGH), Lab PC Boot Failure (MEDIUM), Lab Printer Offline (LOW) | Normal (48h breach alerts HOD) |
| **Admin Office** | Fee Receipt Not Generated (LOW), Bonafide / Document Verification (LOW), ID Card Replacement (LOW) | Normal (48h breach alerts HOD) |
| **Electrical Maintenance** | Exposed Electrical Wire / Sparking Switch (CRITICAL) | Normal (48h breach alerts HOD); priority already CRITICAL |
| **Safety & Campus Security** | Fire Extinguisher / Emergency Exit Hazard (CRITICAL) | **Immediate Escalation:** keywords `safety`, `fire`, `emergency` matched against category **and** department name set `is_escalated = TRUE` at creation + in-app alert to HOD & dept staff (student and department-queue emails are sent; no separate HOD email until the 48h SLA breach). |

---

## 5. 48-Hour SLA Breach & Escalation Architecture

1. **Background SLA Watcher:** An asynchronous cron service runs every 30 minutes (`*/30 * * * *`), plus an **immediate catch-up sweep at server boot** before scheduling.
2. **SLA Query Rule:** Selects all tickets where:
   - `status IN ('OPEN', 'ASSIGNED')`
   - `created_at <= NOW() - INTERVAL '48 HOURS'`
   - `is_escalated = FALSE`
   - Locked with `FOR UPDATE … SKIP LOCKED` so concurrent workers never double-process a ticket.
3. **Escalation Triggers:**
   - Database columns `is_escalated = TRUE`, `escalated_at = NOW()`, `updated_at = NOW()`.
   - In-app notification created for all users with role `hod` **plus department staff** (`role='hod' OR (role='staff' AND department_id = ticket's dept)`).
   - Automated high-priority email dispatched to **every** `role='hod'` user email **and** the ticket's department address (`departments.email`).
   - HOD dashboard highlights the ticket row in **vibrant red**.

---

## 6. Email Notification Blueprint

All critical lifecycle events trigger transactional emails via Nodemailer:

```mermaid
flowchart LR
    Event["Ticket Event\n(Created / Status Change / SLA Breach)"] --> Dispatcher["Email Dispatcher Service"]
    Dispatcher --> TemplateEngine["HTML Email Template Builder"]
    TemplateEngine --> SMTP["Gmail SMTP Service"]
    SMTP --> Inboxes["Recipient Inboxes\n(Student / Staff / HOD)"]
```

| Event Trigger | Recipient | Subject Line Format | Email Body Highlights |
| :--- | :--- | :--- | :--- |
| **Ticket Created** | Student | `[DRIEMS Helpdesk] Ticket Logged: #TKT-{code} - {title}` | Ticket ID, Department, Room, Expected SLA (48h), Link to view status |
| **Ticket Created** | Department queue address (`departments.email`) | `[DRIEMS Helpdesk] New Ticket Assigned: #TKT-{code}` | New ticket in your queue, category, room, priority |
| **Status Changed** | Student | `[DRIEMS Helpdesk] Update on Ticket #TKT-{code}: {new_status}` | Updated status, Technician comments, Next steps |
| **Ticket Reopened** | Dept Staff & all HODs | `[ALERT] Ticket #TKT-{code} Reopened by Student` | Student's explanation, ticket history link |
| **48-Hour SLA Breach** | All HODs & Dept Lead | `[OVERDUE ESCALATION] Ticket #TKT-{code} pending for >48h` | Time elapsed, category, room, current status, direct escalation action link |

> Subjects use the human-readable **ticket code** (`TKT-2026-0001` format), not the numeric primary key.
