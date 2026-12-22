# Campus Helpdesk — Task Division & Roadmap

## 1. Project Overview

Campus Helpdesk is a ticketing system for college campuses. Students report campus problems (Wi-Fi, facilities, safety, etc.), tickets auto-route to the correct department, staff resolve them, and HODs track progress. It is being built as a Progressive Web Application (PWA) — the backend (Steps 1–5) is delivered; the `client/` UI is at Step 1 scaffold (see §5.2).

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

> **How to use:** tick `- [x]` when a task is done and verified by the testing owner for that step. A step is "delivered" only when every box in it is ticked and its acceptance test (Section 4) passes.

### 5.1. Ankit — Backend Development

**Step 1 — Project setup, database, auth & roles**
- [x] Initialize `server/package.json` with all runtime deps (express, pg, zod, bcrypt, jsonwebtoken, dotenv, helmet, cors, multer, cloudinary, nodemailer, node-cron, express-rate-limit) and scripts (`dev` via nodemon, `start`, `lint`, `migrate`)
- [x] Create the `server/src` folder skeleton: `src/config`, `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/middlewares`, `src/cron`, `src/utils`
- [x] Create `server.js` entry point (HTTP listener + graceful shutdown on `SIGTERM`/`SIGINT`)
- [x] Create `src/app.js` (helmet, cors, JSON body parser, `/api` route mounting, centralized error handler)
- [x] Create `src/config/db.js` — `pg.Pool` using `DATABASE_URL` from `.env`, SSL enabled, `max: 10`, `connectionTimeoutMillis: 10000`
- [x] Verify pool connectivity against Neon with `SELECT 1`
- [x] Create `src/config/constants.js` — status enums (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), role names (`student`, `staff`, `hod`), 48h SLA interval
- [x] Execute DDL from docs/05: 6 tables (`departments`, `users`, `ticket_categories`, `tickets`, `ticket_comments`, `notifications`) with all foreign keys and cascades
- [x] Create the 5 performance indexes from docs/05 (`idx_tickets_student_date`, `idx_tickets_dept_status`, `idx_tickets_sla_breach`, `idx_notifications_user_unread`, `idx_comments_ticket_created`)
- [x] Write and run seed script: 5 departments, 15 categories, 3 staff, 1 HOD, demo students (verified: 5 depts / 15 categories / 5 users in DB; hand output to SK for verification)
- [x] Implement `src/utils/token.util.js` — JWT `sign`/`verify` using `JWT_SECRET` and `JWT_EXPIRES_IN`
- [x] Implement `src/utils/validation.schemas.js` — Zod schemas for every request body (login, ticket create, comment, reopen, status update; id/query params validated via `idParamSchema` and query schemas)
- [x] Build `src/middlewares/auth.middleware.js` — parse `Authorization: Bearer`, verify JWT, attach `req.user`, 401 on failure
- [x] Build `src/middlewares/role.middleware.js` — RBAC guard factory for `student` / `staff` / `hod`
- [x] Build `src/middlewares/errorHandler.middleware.js` — standard envelope `{ success: false, error: { code, message, details } }`
- [x] Build `POST /api/auth/login` (controller → service → repository, bcrypt compare, JWT issue)
- [x] Build `GET /api/auth/me` (returns profile from valid token)
- [x] Build `GET /api/categories` metadata endpoint
- [x] Deliver test credentials (seed password: `Driems@2026`, see docs/05) + login smoke results to SK — smoke verified for all 3 roles (student, staff, HOD); delivered in `tests/postman/SCENARIOS.md` §A (acceptance: student, staff, HOD all log in)

**Step 2 — Ticket backend**
- [x] Create `src/repositories/ticket.repo.js` — parameterized SQL for insert/select/update of tickets and comments
- [x] Create `src/repositories/department.repo.js`, `user.repo.js`, `category.repo.js`, `notification.repo.js`
- [x] Implement `src/services/routing.service.js` — map each of the 15 categories to its department queue
- [x] Implement urgent/safety escalation — flagged categories get immediate `CRITICAL` priority + notification row
- [x] Build ticket state machine in `src/services/ticket.service.js` — reject illegal transitions (e.g., `CLOSED → IN_PROGRESS`)
- [x] Build `POST /api/tickets` — create ticket, auto-route to department, write notification for staff
- [x] Build `GET /api/tickets` — paginated list of the student's own tickets only
- [x] Build `GET /api/tickets/:id` — detail with comments; 403 if requester is not owner/staff-of-dept/HOD
- [x] Build `POST /api/tickets/:id/comments` — append comment + notify the other party
- [x] Build `POST /api/tickets/:id/reopen` — only from `RESOLVED`/`CLOSED`, only by the student, with reason
- [x] Build `GET /api/staff/tickets` — department queue with status filters (`OPEN`, `ASSIGNED`, `IN_PROGRESS`)
- [x] Build `PATCH /api/tickets/:id/status` — claim (assignee) + status update with technician notes
- [x] Build `GET /api/admin/tickets` — campus-wide view for HOD dashboard with overdue flag (>48h)
- [x] Build `GET /api/notifications` and `PATCH /api/notifications/:id/read`
- [x] Deliver full ticket-CRUD + routing Postman scenarios to SK (acceptance: created ticket lands in correct dept queue) — delivered as `tests/postman/SCENARIOS.md` (collection build stays with SK, docs/10 §5.3)

**Step 3 — Photo upload support (backend side)**
- [x] Create `src/config/cloudinary.js` — upload config from `CLOUDINARY_*` env vars
- [x] Build `src/middlewares/upload.middleware.js` — multer memory buffer, 5MB limit, `image/*` only, clear 413/415 errors
- [x] Wire photo attachment into `POST /api/tickets` (store secure URL, never raw bytes in DB)
- [x] Reject oversized / non-image uploads with the standard error envelope (hand test cases to SK)

**Step 4 — HOD reporting & CSV export**
- [x] Build `GET /api/admin/reports/monthly` aggregation — average resolution time, counts by status, SLA breach %, per-department breakdown
- [x] Implement `src/utils/csvExporter.util.js` — streaming CSV generation (no full string in memory)
- [x] Build `GET /api/admin/reports/monthly/csv` — `text/csv` download, HOD-only guard
- [x] Verify all admin routes reject `staff` and `student` tokens (403)

**Step 5 — Email, SLA cron, rate limiting, hardening**
- [x] Create `src/config/mailer.js` — Nodemailer transporter (Gmail SMTP, connection pooling enabled)
- [x] Build `src/services/email.service.js` — templates: status change → student, assignment → staff, SLA breach → HOD
- [x] Trigger email on every status change (fire-and-forget with logged failures, never block the response)
- [x] Build `src/cron/slaWatcher.job.js` — node-cron every 30 min, `SELECT ... FOR UPDATE SKIP LOCKED`, escalate tickets older than 48h, write notification + email to HOD
- [x] Build `src/middlewares/rateLimiter.middleware.js` — max 5 tickets per student per calendar day *(implemented as the quota check inside `ticket.service.create` instead of a route middleware — rejected multer/schema requests never consume the 5/day quota; same behavior, PR #13)*
- [x] Final validation pass — every endpoint has a Zod schema; every error returns the standard envelope
- [x] Add 404 handler for unknown API routes + confirm graceful shutdown closes pool and cron cleanly
- [ ] Full regression run with SK against the Postman collection (acceptance: status-change emails arrive, >48h tickets turn red in dashboard)

---

### 5.2. Pragyan — Frontend Development

**Step 1 — Frontend scaffold, routing & auth shell**
- [x] Scaffold `client/` with Vite + React 18 (`npm create vite`)
- [x] Install and configure Tailwind CSS (base config + design tokens; full docs/07 token pass pending)
- [ ] Install Framer Motion and set up the animation primitive components *(package installed; primitives not built yet)*
- [x] Configure `vite.config.js` — PWA plugin, dev proxy `/api` → `http://localhost:5000`
- [ ] Create `public/manifest.webmanifest` (app icons, theme color, `standalone` display) + `public/sw.js` offline cache *(manifest is generated inline by `vite-plugin-pwa`; `public/` + icons `/icon-192.png`, `/icon-512.png` still missing — blocks `npm run build`)*
- [ ] Set up React Router v6 route map: `/` (public), `/login` (public), `/report`, `/my-tickets` (student), `/staff/queue` (staff/hod), `/admin/dashboard` (hod)
- [ ] Build `routes/PrivateRoute.jsx` — redirect to `/login` when no token
- [ ] Build `routes/RoleGuard.jsx` — role-based access (`student` / `staff` / `hod`)
- [ ] Configure code splitting with `React.lazy` + `<Suspense>` (landing page decoupled from student shell)
- [x] Build `api/axiosInstance.js` — base URL from `VITE_API_URL`, automatic `Authorization: Bearer` injection, 401 → logout + redirect
- [ ] Build `api/endpoints.js` — one constant per backend endpoint from docs/06 *(partial: missing `PATCH /notifications/:id/read` and `GET /admin/reports/monthly/csv`)*
- [x] Build `state/authStore.js` (Zustand, persisted session/token) — `state/ticketStore.js` still pending *(tickets cache + unread badge)*
- [ ] Build animated `LandingPage` shell — Hero, About, Contact sections with scroll animations
- [ ] Build `Login.jsx` wired to `POST /api/auth/login`; store token; route by role on success
- [ ] Deliver to Gourav: login works for all 3 roles, landing page renders (acceptance for Step 1)

> **Blocker:** `client/src/main.jsx` imports `./App.jsx`, which does not exist yet — the client cannot build until the App shell lands.

**Step 3 — Student screens**
- [ ] Build `ReportTicket.jsx` form — title, description, category dropdown (from `GET /api/categories`), room number, photo upload, client-side validation mirroring backend Zod rules
- [ ] Implement photo upload through `POST /tickets` multipart (server-mediated Cloudinary upload with progress indicator — see docs/03 §2.5; no direct browser→Cloudinary signing yet)
- [ ] Build `MyTickets.jsx` list — status badges, relative timestamps, pull-to-refresh
- [ ] Build ticket detail view with status stepper (OPEN → ASSIGNED → IN_PROGRESS → RESOLVED) and comment thread
- [ ] Build comment composer + reopen dialog (reason required) wired to backend endpoints
- [ ] Polish landing page interactive sections — must hold 60fps (hand perf test to Gourav)
- [ ] Deliver to Gourav: full ticket submitted from a real phone browser (acceptance for Step 3)

**Step 4 — Staff queue & HOD dashboard**
- [ ] Build `StaffQueue.jsx` — status filter tabs (`OPEN` / `ASSIGNED` / `IN_PROGRESS`), department-scoped cards
- [ ] Build Ticket Action Drawer — claim ticket, change status, add technician note (PATCH endpoint)
- [ ] Build `HODDashboard.jsx` — campus-wide stats, per-department breakdown from `GET /api/admin/tickets`
- [ ] Add red overdue badges for tickets >48h (`is_escalated` / age calc) with Framer Motion emphasis animation
- [ ] Build "Download Monthly Report (CSV)" button — fetch blob from `/api/admin/reports/monthly/csv`, client-side download trigger
- [ ] Deliver to Gourav: staff claims and resolves a ticket; HOD sees overdue turn red (acceptance for Step 4)

**Step 5 — Notifications, error states, offline**
- [ ] Build global error boundaries — 404 page, 500 fallback with retry
- [ ] Build offline indicator banner (PWA `online`/`offline` events + SW status)
- [ ] Build notification center — bell icon, unread count badge, dropdown list wired to `GET /api/notifications`
- [ ] Implement "mark as read" optimistic update (`PATCH /api/notifications/:id/read`)
- [ ] Final accessibility + responsive pass on all screens (mobile-first per docs/07)

---

### 5.3. SK — Backend Testing

**Step 1 — Auth & database verification**
- [ ] Test `POST /api/auth/login` in Postman for all 3 roles (student, staff, HOD) — assert token shape, `expiresIn`, and role in payload
- [ ] Test `GET /api/auth/me` with valid, missing, and malformed tokens (expect 200 / 401 / 401)
- [ ] Test wrong password and unknown email responses (assert no user enumeration leak)
- [ ] Verify seed data with `psql`: exactly 5 departments, 15 categories, 3 staff, 1 HOD, demo students
- [ ] Verify all 6 tables exist with correct foreign keys; verify the 5 indexes exist (`\di`)
- [ ] Document test credentials in the Postman collection README (never commit real secrets)

**Step 2 — Ticket CRUD & routing collection**
- [ ] Build Postman collection covering `POST /api/tickets` happy path — assert ticket created, correct `department_id` auto-routed from category
- [ ] Add tests for `GET /api/tickets` (own tickets only) and `GET /api/tickets/:id` (owner vs stranger → 403)
- [ ] Add tests for `POST /api/tickets/:id/comments` and `POST /api/tickets/:id/reopen`
- [ ] Add tests for staff endpoints: `GET /api/staff/tickets` (status filters) and `PATCH /api/tickets/:id/status` (claim + status change)
- [ ] Add tests for HOD endpoints: `GET /api/admin/tickets` and rejection of staff/student tokens (403)
- [ ] Add tests for notifications: `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- [ ] Run all 6 ticket states through the state machine — assert illegal transitions return **409 `ILLEGAL_TRANSITION`** (role-blocked transitions return **403 `TRANSITION_FORBIDDEN`**; there is no 422)
- [ ] Export collection + environment to `docs/` or `tests/postman/` for the team

**Step 3 — Uploads & edge cases**
- [ ] Test `multipart/form-data` photo upload: valid image (200), >5MB (413), non-image file (415), missing file (400)
- [ ] Edge cases on ticket create: title < 5 chars, invalid `category_id`, missing `room`, missing required field — each returns **400** `VALIDATION_ERROR` (or `INVALID_CATEGORY`) with `details[]`
- [ ] Verify both rate limits: 6th ticket/day → **429 `DAILY_LIMIT_REACHED`** (service-level quota, shipped in PR #13), and login brute force → **429 `RATE_LIMITED`** after 10 attempts/15min/IP (`loginRateLimiter.middleware.js`)
- [ ] Fuzz check: SQL injection attempts in text fields return safely (parameterized queries hold)

**Step 4 — Authorization & rate limiting**
- [ ] Write unit tests for the 5-tickets-per-student-per-day rate limiter (5th ok, 6th blocked, resets next day)
- [ ] Verify staff isolation: staff A cannot see or PATCH tickets of department B (403)
- [ ] Verify HOD-only routes reject `staff` and `student` tokens
- [ ] Verify student cannot reopen another student's ticket
- [ ] Regression: re-run the full Step 2 collection after Step 4 code lands

**Step 5 — Email & SLA verification**
- [ ] Test Nodemailer with an Ethereal test inbox — assert status-change email sent with correct template/links
- [ ] Test assignment email to staff and SLA-breach email to HOD
- [ ] Test SLA cron: seed a ticket aged 49h, run `slaWatcher.job.js` manually, assert `is_escalated = TRUE` + notification row + email
- [ ] Verify rate-limited user still receives proper error envelope under load
- [ ] Final full-suite pass: Postman collection green; write known-issues list for the team

---

### 5.4. Gourav — Frontend Testing

**Step 1 — First UI pass**
- [ ] Verify landing page renders on Chrome, Firefox, and Edge (desktop)
- [ ] Verify login flow for all 3 roles redirects to the correct home route
- [ ] Verify role guards: student hitting `/admin/dashboard` is redirected (no blank screen)
- [ ] Check console for React errors/warnings on every route

**Step 3 — Performance & PWA**
- [ ] Profile landing page animations — must hold 60fps on a low-end Android device (Chrome DevTools performance recording)
- [ ] Test PWA "Add to Home Screen" on Android Chrome — installs, opens standalone, icon/manifest correct
- [ ] Test PWA "Add to Home Screen" on iOS Safari — Add to Home Screen works, standalone mode correct
- [ ] Test offline mode: kill network, app shell loads from service worker, offline banner appears
- [ ] Submit a real ticket from a smartphone browser end-to-end (acceptance for Step 3)

**Step 4 — Staff & HOD screens**
- [ ] Verify staff queue status tabs filter correctly and only show own-department tickets
- [ ] Verify claim → status change → technician note round trip updates the UI without manual refresh
- [ ] Verify HOD dashboard shows red overdue badges for tickets >48h
- [ ] Verify CSV download button produces a valid, openable CSV with correct columns

**Step 5 — Error states & notifications**
- [ ] Trigger 404 (unknown route) and 500 (forced API error) — friendly error pages render with retry
- [ ] Verify offline banner appears/disappears with connectivity changes
- [ ] Verify notification bell shows unread count, marks read, and count decrements optimistically

**Mobile Usability Testing**
- [ ] Conduct mobile usability walkthrough with 5 DRIEMS batchmates (scripted tasks: report issue, track status)
- [ ] Record all bugs in the issue tracker with device/OS/screenshots
- [ ] Regression-verify each fixed bug before sprint close

---

## 6. Assignment Summary

| Member | Assigned Work |
|--------|--------------|
| **Ankit** | Backend development only |
| **Pragyan** | Frontend development only |
| **SK** | Backend testing only |
| **Gourav** | Frontend testing only |

**Database:** NeoDB PostgreSQL — used by Ankit for backend development and verified by SK for testing.
