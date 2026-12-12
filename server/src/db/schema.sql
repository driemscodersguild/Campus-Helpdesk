-- Campus Helpdesk — Full DDL (docs/05 §2 + §3)
-- Applied once by migrate.js (guarded by to_regclass check).

CREATE TYPE user_role AS ENUM ('student', 'staff', 'hod');
CREATE TYPE priority_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE ticket_status AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED');
CREATE TYPE notification_type AS ENUM ('INFO', 'STATUS_CHANGE', 'ESCALATION');

CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    email VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'student',
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    phone_number VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT check_staff_department CHECK (role != 'staff' OR department_id IS NOT NULL)
);

CREATE TABLE ticket_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    default_priority priority_level NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    ticket_code VARCHAR(30) NOT NULL UNIQUE, -- e.g. TKT-2026-1042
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

CREATE TABLE ticket_comments (
    id SERIAL PRIMARY KEY,
    ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    comment TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

-- Performance indexes (docs/05 §3)
CREATE INDEX idx_tickets_student_date ON tickets(student_id, created_at);
CREATE INDEX idx_tickets_dept_status ON tickets(department_id, status);
CREATE INDEX idx_tickets_sla_breach ON tickets(created_at, is_escalated)
    WHERE status IN ('OPEN', 'ASSIGNED');
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_comments_ticket_created ON ticket_comments(ticket_id, created_at ASC);
