# Campus Helpdesk — Database Design & Schema

## 1. Entity-Relationship (ER) Diagram

The system uses **PostgreSQL** with 6 normalized core tables linked by explicit foreign-key constraints to guarantee data integrity across users, departments, tickets, and notifications.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : "employs (staff)"
    DEPARTMENTS ||--o{ TICKET_CATEGORIES : "manages"
    DEPARTMENTS ||--o{ TICKETS : "assigned_queue"
    
    USERS ||--o{ TICKETS : "reports (student)"
    USERS ||--o{ TICKETS : "assigned_to (staff)"
    USERS ||--o{ TICKET_COMMENTS : "authors"
    USERS ||--o{ NOTIFICATIONS : "receives"
    
    TICKET_CATEGORIES ||--o{ TICKETS : "categorizes"
    
    TICKETS ||--o{ TICKET_COMMENTS : "contains"
    TICKETS ||--o{ NOTIFICATIONS : "triggers"

    DEPARTMENTS {
        int id PK
        string name UK
        string description
        string email
        timestamp created_at
    }

    USERS {
        int id PK
        string full_name
        string email UK
        string password_hash
        string role "student | staff | hod"
        int department_id FK "nullable"
        string phone_number
        timestamp created_at
    }

    TICKET_CATEGORIES {
        int id PK
        string name UK
        int department_id FK
        string default_priority "LOW | MEDIUM | HIGH | CRITICAL"
        timestamp created_at
    }

    TICKETS {
        int id PK
        string ticket_code UK
        string title
        text description
        string room
        string photo_url
        string status "OPEN | ASSIGNED | IN_PROGRESS | RESOLVED | CLOSED | REOPENED"
        string priority "LOW | MEDIUM | HIGH | CRITICAL"
        int category_id FK
        int department_id FK
        int student_id FK
        int assigned_staff_id FK "nullable"
        boolean is_escalated
        timestamp escalated_at "nullable"
        timestamp resolved_at "nullable"
        int reopen_count
        timestamp created_at
        timestamp updated_at
    }

    TICKET_COMMENTS {
        int id PK
        int ticket_id FK
        int author_id FK
        text comment
        boolean is_internal "false = visible to student"
        timestamp created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        int ticket_id FK "nullable"
        string title
        text message
        string type "INFO | STATUS_CHANGE | ESCALATION"
        boolean is_read
        timestamp created_at
    }
```

---

## 2. Table Specifications & DDL Scripts

### 2.1. `departments` Table
Holds campus departments responsible for issue resolution.

```sql
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    email VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.2. `users` Table
Stores student, staff, and administrator/HOD accounts with role designations.

```sql
CREATE TYPE user_role AS ENUM ('student', 'staff', 'hod');

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'student',
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    phone_number VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Constraint: Staff users must have a department assigned
ALTER TABLE users ADD CONSTRAINT check_staff_department 
    CHECK (role != 'staff' OR department_id IS NOT NULL);
```

### 2.3. `ticket_categories` Table
Categorizes student complaints and maps them automatically to responsible departments.

```sql
CREATE TYPE priority_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

CREATE TABLE ticket_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    default_priority priority_level NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.4. `tickets` Table
Core transactional entity representing reported campus problems.

```sql
CREATE TYPE ticket_status AS ENUM (
    'OPEN', 
    'ASSIGNED', 
    'IN_PROGRESS', 
    'RESOLVED', 
    'CLOSED', 
    'REOPENED'
);

CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    ticket_code VARCHAR(30) NOT NULL UNIQUE, -- e.g., TKT-2026-1042
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    room VARCHAR(80) NOT NULL,
    photo_url VARCHAR(500),
    status ticket_status NOT NULL DEFAULT 'OPEN',
    priority priority_level NOT NULL DEFAULT 'MEDIUM',
    category_id INT NOT NULL REFERENCES ticket_categories(id) ON DELETE RESTRICT,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_staff_id INT REFERENCES users(id) ON DELETE SET NULL,
    is_escalated BOOLEAN NOT NULL DEFAULT FALSE,
    escalated_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    reopen_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2.5. `ticket_comments` Table
Maintains conversation, internal notes, and audit remarks per ticket.

```sql
CREATE TABLE ticket_comments (
    id SERIAL PRIMARY KEY,
    ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    comment TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2.6. `notifications` Table
Stores notifications delivered to students, staff, and HODs.

```sql
CREATE TYPE notification_type AS ENUM ('INFO', 'STATUS_CHANGE', 'ESCALATION');

CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ticket_id INT REFERENCES tickets(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type notification_type NOT NULL DEFAULT 'INFO',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Performance Indexes

```sql
-- Index for student ticket history and daily limit checks
CREATE INDEX idx_tickets_student_date ON tickets(student_id, created_at);

-- Index for staff queue queries filtered by department and status
CREATE INDEX idx_tickets_dept_status ON tickets(department_id, status);

-- Index for 48-hour SLA breach cron job
CREATE INDEX idx_tickets_sla_breach ON tickets(created_at, is_escalated) 
    WHERE status IN ('OPEN', 'ASSIGNED');

-- Index for user notifications
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);

-- Index for ticket comments chronological display
CREATE INDEX idx_comments_ticket_created ON ticket_comments(ticket_id, created_at ASC);
```

---

## 4. Master Seed Data Script

The seed script initializes **5 departments**, **15 categories**, **3 staff members**, **1 HOD**, and **1 sample student** to satisfy Step 1 of the handbook. The canonical files live at `server/src/db/schema.sql` and `server/src/db/seed.sql`; both are applied idempotently by `node src/db/migrate.js` (`npm run migrate`), which guards with `to_regclass` so re-runs are safe.

```sql
-- 1. SEED DEPARTMENTS (5)
INSERT INTO departments (id, name, description, email) VALUES
(1, 'Maintenance', 'Handles plumbing, classroom furniture, fans, lights, and AC', 'maintenance@driems.edu.in'),
(2, 'IT Department', 'Manages campus Wi-Fi, lab computers, servers, and projectors', 'ithelpdesk@driems.edu.in'),
(3, 'Admin Office', 'Student fee receipts, bonafide certificates, and identity cards', 'admin@driems.edu.in'),
(4, 'Electrical Maintenance', 'High-voltage lines, sub-stations, backup generators, and switches', 'electrical@driems.edu.in'),
(5, 'Safety & Campus Security', 'Fire safety, emergency hazards, CCTV, and physical security', 'safety@driems.edu.in')
ON CONFLICT (id) DO NOTHING;

-- 2. SEED USERS (HOD, Staff, Student)
-- Default password for all seeded demo accounts is 'Driems@2026'.
-- The bcrypt hash below is the REAL hash from server/src/db/seed.sql (cost 10);
-- copy-pasting this doc's SQL gives working logins. To rotate, regenerate with:
--   node -e "console.log(require('bcrypt').hashSync('Driems@2026', 10))"
INSERT INTO users (id, full_name, email, password_hash, role, department_id, phone_number) VALUES
(1, 'Prof. S. K. Nayak', 'hod@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'hod', NULL, '+919876543210'),
(2, 'Ramesh Kumar (Tech)', 'ramesh.it@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 2, '+919876543211'),
(3, 'Bikash Mohanty (Plumbing/AC)', 'bikash.maint@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 1, '+919876543212'),
(4, 'Anita Sahoo (Admin)', 'anita.admin@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 3, '+919876543213'),
(5, 'Aman Verma (Student)', 'aman.student@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'student', NULL, '+919876543214')
ON CONFLICT (id) DO NOTHING;

-- 3. SEED TICKET CATEGORIES (15)
INSERT INTO ticket_categories (id, name, department_id, default_priority) VALUES
(1, 'Projector / AV System Malfunction', 2, 'HIGH'),
(2, 'Campus Wi-Fi / Internet Disconnected', 2, 'HIGH'),
(3, 'Lab PC Hardware / OS Boot Failure', 2, 'MEDIUM'),
(4, 'Lab Printer / Scanner Offline', 2, 'LOW'),
(5, 'Classroom AC / Cooling Failure', 1, 'MEDIUM'),
(6, 'Ceiling Fan / Tube Light Broken', 1, 'MEDIUM'),
(7, 'Restroom Water Tap Leaking / Clogged', 1, 'MEDIUM'),
(8, 'Door Lock / Window Glass Damaged', 1, 'LOW'),
(9, 'Classroom Desk / Bench Broken', 1, 'LOW'),
(10, 'Drinking Water Cooler Filter Issue', 1, 'MEDIUM'),
(11, 'Fee Payment Receipt Not Generated', 3, 'LOW'),
(12, 'Bonafide / Document Verification Delay', 3, 'LOW'),
(13, 'Student ID Card Replacement Request', 3, 'LOW'),
(14, 'Exposed Electrical Wire / Sparking Switch', 4, 'CRITICAL'),
(15, 'Fire Extinguisher / Emergency Exit Hazard', 5, 'CRITICAL')
ON CONFLICT (id) DO NOTHING;

-- Synchronize sequences for autoincrement IDs
SELECT setval('departments_id_seq', (SELECT MAX(id) FROM departments));
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('ticket_categories_id_seq', (SELECT MAX(id) FROM ticket_categories));
```
