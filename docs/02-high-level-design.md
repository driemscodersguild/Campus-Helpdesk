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
        PostgresDB[("PostgreSQL Database\n- Users & Roles\n- Tickets & Audits\n- Categories & Depts\n- Notifications")]
    end

    subgraph ExternalServices["External Cloud Services"]
        Cloudinary["Cloudinary CDN\n(Image Uploads & Optimizations)"]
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
    API->>DB: Insert In-App Notification (Student & Dept Staff)
    API->>Mail: Dispatch "Ticket Received" confirmation email to Student
    API-->>S: Return Ticket ID (e.g., #TKT-1042)

    Staff->>API: GET /staff/tickets (Filtered by Staff Department)
    API->>DB: Query tickets WHERE department_id = staff.dept_id
    API-->>Staff: Return ticket queue

    Staff->>API: PATCH /tickets/:id/status (ASSIGNED to self / IN_PROGRESS)
    API->>DB: Update Ticket status, assigned_staff_id, updated_at
    API->>DB: Insert Audit Comment & In-App Notification
    API->>Mail: Dispatch "Ticket Status Update" email to Student

    Staff->>API: PATCH /tickets/:id/status (RESOLVED with resolution note)
    API->>DB: Update status = RESOLVED, resolved_at = NOW()
    API->>Mail: Dispatch "Issue Resolved" email to Student

    alt Student confirms fix
        S->>API: PATCH /tickets/:id/status (CLOSED)
        API->>DB: Update status = CLOSED
    else Issue persists
        S->>API: POST /tickets/:id/reopen (Reason)
        API->>DB: Update status = REOPENED, bump reopen_count
        API->>Mail: Alert Assigned Staff & HOD
    end
```

---

## 3. Ticket State Machine

A ticket moves strictly according to the defined deterministic state machine:

```mermaid
stateDiagram-v2
    [*] --> OPEN: Student creates ticket

    OPEN --> ASSIGNED: Staff claims or manager assigns
    OPEN --> ESCALATED: > 48 Hours in OPEN without claim
    
    ASSIGNED --> IN_PROGRESS: Technician begins investigation/repair
    ASSIGNED --> ESCALATED: > 48 Hours in ASSIGNED without progress

    ESCALATED --> IN_PROGRESS: HOD reassigns / Staff takes urgent action

    IN_PROGRESS --> RESOLVED: Problem fixed and verified by staff

    RESOLVED --> CLOSED: Student confirms resolution or auto-closed after 5 days
    RESOLVED --> REOPENED: Student reports problem persists

    REOPENED --> IN_PROGRESS: Technician resumes resolution
    REOPENED --> ESCALATED: Reopened multiple times
```

### State Definitions & Rules
| State | Description | Who Can Transition | Allowed Next States |
| :--- | :--- | :--- | :--- |
| **OPEN** | Newly submitted ticket waiting in department queue | System (on creation) | `ASSIGNED`, `ESCALATED` |
| **ASSIGNED** | Claimed by a staff member or assigned by supervisor | Staff, HOD | `IN_PROGRESS`, `OPEN`, `ESCALATED` |
| **IN_PROGRESS**| Work actively taking place (parts ordered, technician on site) | Assigned Staff, HOD | `RESOLVED`, `ASSIGNED` |
| **RESOLVED** | Problem addressed; awaiting student confirmation | Assigned Staff, HOD | `CLOSED`, `REOPENED` |
| **CLOSED** | Successfully finished and verified | Student, System | None (Terminal) |
| **REOPENED** | Fix was unsatisfactory; student re-flagged the issue | Student | `IN_PROGRESS`, `ASSIGNED` |
| **ESCALATED** | Exceeded 48h SLA threshold or marked `Safety/Urgent` | System Cron, HOD | `IN_PROGRESS`, `ASSIGNED`, `RESOLVED` |

---

## 4. Automated Department Routing Matrix

Tickets are automatically bound to department queues upon creation based on the category selected:

| Category | Typical Issues Included | Destination Department | Priority Default | Escalation Protocol |
| :--- | :--- | :--- | :--- | :--- |
| **Classroom Equipment** | Projector blank, mic failure, AC remote dead, faulty fan, tube lights flickering | **Maintenance** | Medium | Normal (48h breach alerts HOD) |
| **IT, Wi-Fi & Labs** | Hostel Wi-Fi dead, lab switch down, IP address conflicts, desktop OS boot error | **IT Department** | High | Normal (48h breach alerts HOD) |
| **Campus Maintenance** | Restroom pipe leaking, door lock jammed, corridor switch sparking | **Maintenance** | Medium | Normal (48h breach alerts HOD) |
| **Administrative** | Fee payment receipt missing, ID card endorsement, bonafide verification | **Admin Office** | Low | Normal (48h breach alerts HOD) |
| **Safety / Urgent** | Exposed high-voltage wire, gas leak in chemistry lab, structural hazard | **HOD + Maintenance** | **Critical** | **Immediate Escalation:** Immediate email alert sent to HOD and Maintenance Lead upon creation. |

---

## 5. 48-Hour SLA Breach & Escalation Architecture

1. **Background SLA Watcher:** An asynchronous cron service runs every 30 minutes.
2. **SLA Query Rule:** Selects all tickets where:
   - `status IN ('OPEN', 'ASSIGNED')`
   - `created_at <= NOW() - INTERVAL '48 HOURS'`
   - `is_escalated = FALSE`
3. **Escalation Triggers:**
   - Database column `is_escalated` set to `TRUE`.
   - In-app notification created for all users with role `hod`.
   - Automated high-priority email dispatched to `hod@driems.edu.in` and respective department supervisor.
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
| **Ticket Created** | Student | `[DRIEMS Helpdesk] Ticket Logged: #TKT-{id} - {title}` | Ticket ID, Department, Room, Expected SLA (48h), Link to view status |
| **Status Changed** | Student | `[DRIEMS Helpdesk] Update on Ticket #TKT-{id}: {new_status}` | Updated status, Technician comments, Next steps |
| **Ticket Reopened** | Staff & HOD | `[ALERT] Ticket #TKT-{id} Reopened by Student` | Student's explanation, ticket history link |
| **48-Hour SLA Breach** | HOD & Dept Lead | `[OVERDUE ESCALATION] Ticket #TKT-{id} pending for >48h` | Time elapsed, category, room, current status, direct escalation action link |
