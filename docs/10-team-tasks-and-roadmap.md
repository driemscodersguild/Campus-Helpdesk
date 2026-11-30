# Campus Helpdesk — Task Division & Roadmap

## 1. Project Overview

Campus Helpdesk is a ticketing system for college campuses. Students report campus problems (Wi-Fi, facilities, safety, etc.), tickets auto-route to the correct department, staff resolve them, and HODs track progress. It is built as a Progressive Web App (PWA).

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend Runtime** | Node.js | Server-side JavaScript runtime |
| **Backend Framework** | Express.js | REST API server, routes, and middleware |
| **Database** | NeoDB PostgreSQL | Relational database for users, departments, tickets, comments, notifications |
| **Database Client** | pg (`pg.Pool`) | PostgreSQL connection pool with SSL |
| **Authentication** | JWT (JSON Web Tokens) | Stateless login and role-based access control |
| **Password Hashing** | Bcrypt | Secure password storage |
| **Email Service** | Nodemailer | Email alerts via Gmail SMTP |
| **Frontend Framework** | React 18 | User interface library |
| **Build Tool** | Vite | Fast frontend dev server and bundler |
| **Styling** | Tailwind CSS | Utility-first CSS framework |
| **Animations** | Framer Motion | Page and component animations |
| **Routing** | React Router v6 | Client-side routing and protected routes |
| **State Management** | Zustand or React Context | Client-side ticket and auth state |
| **File Uploads** | Cloudinary | Photo upload and image streaming |
| **HTTP Client** | Axios or Fetch | API requests with Bearer token injection |
| **PWA** | vite-plugin-pwa | Offline support, manifest, Add to Home Screen |
| **API Testing** | Postman | Backend API test collection |
| **Database Testing** | psql / pgAdmin | NeoDB PostgreSQL query verification |
| **Email Testing** | Gmail test accounts / Ethereal | Verify Nodemailer email delivery |

---

## 3. Team Structure & Task Division

The project has **4 members**. Each member owns exactly one track. Each member works independently on their assigned track.

| Member | Track | Responsibility |
|--------|-------|----------------|
| **Ankit** | Backend Development | All backend APIs, NeoDB PostgreSQL database, authentication, ticket routing, email, SLA cron, rate limiting |
| **Pragyan** | Frontend Development | All React/PWA UI, screens, dashboards, components, state management |
| **SK** | Backend Testing | Postman tests, backend unit tests, edge cases, NeoDB PostgreSQL seeding verification, email sending verification |
| **Gourav** | Frontend Testing | Animation performance, PWA installation testing, mobile usability testing |

---

## 4. Delivery Roadmap

The project delivers through **5 steps**.

| Step | Milestone Scope | Acceptance Criteria | Development Lead | Testing Support |
| :---: | :--- | :--- | :---: | :---: |
| **1** | Repo setup, login, roles, seed data (5 departments, 15 categories, 3 staff, 1 HOD) + animated landing page shell | A student, staff, and HOD can log in; visitors see the animated landing page (Home, About, Contact). | Ankit & Pragyan | SK & Gourav |
| **2** | Ticket backend: create ticket, auto-routing, status updates, comments, reopen | Postman creates a ticket and routes it correctly to the department queue. | Ankit | SK |
| **3** | Student screens: mobile form with photo upload, ticket list, detail stepper, interactive landing sections | A real problem ticket is submitted from a smartphone browser/PWA; landing page animations render at 60fps. | Pragyan | Gourav |
| **4** | Staff queue, HOD dashboard with overdue highlight (red), monthly CSV export | Staff and HOD manage, update, and export tickets on the web. | Pragyan | Gourav |
| **5** | Email alerts, 48-hour SLA cron alert, validation, error pages | Student is emailed on every status change; HOD is alerted on tickets older than 48 hours. | Ankit | SK |

---

## 5. Member-Wise Task Checklists

### 5.1. Ankit — Backend Development

**Step 1**
- Initialize Express.js project structure (`controllers`, `services`, `repositories`, `middlewares`)
- Set up NeoDB PostgreSQL connection pool (`pg.Pool`) and SSL configuration
- Implement JWT sign and verify utilities (`token.util.js`)
- Build `auth.middleware.js` and `role.middleware.js` to guard endpoints based on roles (`student`, `staff`, `hod`)

**Step 2**
- Implement ticket auto-routing service (`routing.service.js`) mapping categories to department queues
- Implement urgent/safety escalation logic (immediate critical priority)
- Build ticket state machine validation logic in `ticket.service.js`

**Step 4**
- Build `GET /admin/reports/monthly` data aggregation query calculating average resolution time and breach percentages
- Implement secure streaming CSV generation for the HOD report

**Step 5**
- Configure Nodemailer with Gmail SMTP and connection pooling
- Build the 48-Hour SLA Watcher cron job (`slaWatcher.job.js`) running every 30 minutes with row-level locking (`SKIP LOCKED`)
- Implement rate-limiting middleware (maximum 5 tickets per student per day)

---

### 5.2. Pragyan — Frontend Development

**Step 1**
- Scaffold React 18 + Vite frontend with Tailwind CSS and Framer Motion
- Configure `vite-plugin-pwa` with `manifest.webmanifest` (app icons, theme color, standalone mode)
- Set up React Router v6 with public landing page (`/`), public auth (`/login`), and Role-Based Route Guards (`<ProtectedRoute role="student" />`)
- Setup code splitting (`React.lazy`) so the animated landing page and dashboards are decoupled from the core student shell
- Configure global Axios / Fetch client with automatic Bearer token injection and 401 redirect

**Step 3**
- Architect student state management (Zustand or React Context) for ticket caching
- Implement Cloudinary direct photo upload / stream handler on the frontend

**Step 4**
- Build Staff Department Queue screen (`/staff/queue`) with status filtering tabs (`OPEN`, `ASSIGNED`, `IN_PROGRESS`)
- Build Ticket Action Drawer for staff to claim tickets and update status with technician notes
- Build HOD Analytics Dashboard (`/admin/dashboard`) with red visual badges for overdue tickets (> 48h)
- Implement "Download Monthly Report (CSV)" button with client-side blob download trigger

**Step 5**
- Build global 404, 500 error boundaries and offline indicator banner
- Implement in-app notification center bell icon with unread badge count

---

### 5.3. SK — Backend Testing

**Step 1**
- Test `POST /auth/login` endpoint using Postman and document test credentials
- Verify NeoDB PostgreSQL database seeding using `psql` or pgAdmin

**Step 2**
- Build and export a complete Postman Collection covering all ticket CRUD and routing scenarios

**Step 3**
- Test multipart/form-data upload for photo attachments
- Test edge cases: ticket title too short, invalid category ID, missing room number

**Step 4**
- Write backend unit tests for the 5-ticket daily rate limiter
- Verify that staff can only see tickets belonging to their own department

**Step 5**
- Test Nodemailer sending using Gmail test accounts or Ethereal test inbox

---

### 5.4. Gourav — Frontend Testing

**Step 3**
- Profile animation performance (ensure 60fps on low-end Android mobile devices)
- Test PWA "Add to Home Screen" on both Android (Chrome) and iOS (Safari)

**Mobile Usability Testing**
- Conduct mobile usability walkthrough with 5 DRIEMS batchmates
- Record bugs in the issue tracker

---

## 6. Assignment Summary

| Member | Assigned Work |
|--------|--------------|
| **Ankit** | Backend development only |
| **Pragyan** | Frontend development only |
| **SK** | Backend testing only |
| **Gourav** | Frontend testing only |

**Database:** NeoDB PostgreSQL — used by Ankit for backend development and verified by SK for testing.
