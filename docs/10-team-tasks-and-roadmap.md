# Campus Helpdesk — Team Task Division & Roadmap (Member-Wise TODO)

## 1. Team Structure & Mentorship Pairing

The engineering team consists of **4 members**: 2 experienced developers and 2 first-year students. Tasks are divided to balance architectural complexity, velocity, and hands-on mentorship.

```mermaid
flowchart TD
    subgraph SeniorTrack["Experienced Developers (Architecture & Mentorship)"]
        Ankit["Ankit\nBackend Lead & System Architect\n- DB Engine & Pool\n- Auth & RBAC Core\n- 48h SLA Cron Engine\n- Architecture & Reviews"]
        Pragyan["Pragyan\nFrontend Lead & PWA Architect\n- React + Vite PWA Shell\n- Service Worker & Cache\n- Staff Queue & HOD Portal\n- CSV Export & Reviews"]
    end

    subgraph JuniorTrack["First-Year Students (High-Growth Implementation)"]
        SK["SK (1st Year)\nJunior Backend & QA Engineer\n- Database Seed Scripts\n- Zod Validation Schemas\n- Postman Test Collection\n- Nodemailer Email Templates"]
        Gourav["Gourav (1st Year)\nJunior Frontend & UI Engineer\n- Tailwind CSS / Components\n- Student Login UI\n- 'Report a Problem' Form\n- Student Ticket List & Stepper"]
    end

    Ankit -.->|Mentors & Code Reviews| SK
    Pragyan -.->|Mentors & Code Reviews| Gourav
    Ankit <-->|Architectural Sync & API Contracts| Pragyan
    SK <-->|Integration & Contract Testing| Gourav
```

---

## 2. Mentorship & Week 4 Second-Owner Rotation

> **Handbook Rule:** *"Every area also gets a second owner from week 4, so knowledge is never held by one person."*

- **Weeks 1–3 (Foundation & Specialization):**
  - **Ankit & SK** build the backend infrastructure, database schemas, and REST endpoints.
  - **Pragyan & Gourav** build the responsive PWA shell, UI design system, student screens, and staff views.
- **Week 4 Onward (Knowledge Cross-Training & Second Owners):**
  - **SK pairs with Gourav** to learn frontend React state management and form handling; Gourav gains full visibility into backend models and routes.
  - **Ankit and Pragyan** cross-review and take co-ownership of DevOps, CI/CD pipeline, and Cloud deployment on Render, Supabase, and Vercel.

---

## 3. Step-by-Step Delivery Roadmap

| Step | Milestone Scope | Done When (Acceptance Criteria) | Primary Leads | Supporting Juniors |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Repo, login, roles, seed data (5 depts, 15 categories, 3 staff, 1 HOD) + Animated Landing Page Shell | A student, staff, and HOD can log in; visitors see animated landing page (Home, About, Contact). | Ankit & Pragyan | SK & Gourav |
| **2** | Ticket backend: create with auto-routing, status updates, comments, reopen | Postman creates a ticket and routes correctly to department queue. | Ankit | SK |
| **3** | Student screens: mobile form with photo upload, ticket list, detail stepper, interactive landing sections | A real problem ticket is submitted from a smartphone browser/PWA; landing page animations render at 60fps. | Pragyan | Gourav |
| **4** | Staff queue, HOD dashboard with overdue highlight (red), monthly CSV | Staff and HOD manage, update, and export tickets on web. | Pragyan | Gourav |
| **5** | Email alerts, 48-hour SLA cron alert, validation, error pages | Student is emailed on every status change; HOD alerted on >48h tickets. | Ankit | SK |
| **6** | Two-week live campus pilot with real DRIEMS students | Real student complaint is logged, fixed by staff, and closed. | Entire Team (All 4) | Entire Team (All 4) |

---

## 4. Member-Wise Detailed TODO Checklists

### 4.1. Ankit — Backend Lead & System Architect
- [ ] **Step 1:**
  - [ ] Initialize Express.js project structure (`controllers`, `services`, `repositories`, `middlewares`).
  - [ ] Set up PostgreSQL connection pool (`pg.Pool`) and SSL configuration.
  - [ ] Implement JWT sign and verify utilities (`token.util.js`).
  - [ ] Build `auth.middleware.js` and `role.middleware.js` to guard endpoints based on roles (`student`, `staff`, `hod`).
  - [ ] Conduct 1-on-1 walkthrough with SK on Git branching and PR etiquette.
- [ ] **Step 2:**
  - [ ] Implement ticket auto-routing service (`routing.service.js`) mapping categories to department queues.
  - [ ] Implement urgent/safety escalation logic (immediate critical priority).
  - [ ] Build ticket state machine validation logic in `ticket.service.js`.
  - [ ] Review SK's repository queries and PR for ticket comments and reopening.
- [ ] **Step 4:**
  - [ ] Build `GET /admin/reports/monthly` data aggregation query calculating average resolution time and breach percentages.
  - [ ] Implement secure streaming CSV generation for the HOD report.
- [ ] **Step 5:**
  - [ ] Configure Nodemailer with Gmail SMTP and connection pooling.
  - [ ] Build the 48-Hour SLA Watcher cron job (`slaWatcher.job.js`) running every 30 minutes with row-level locking (`SKIP LOCKED`).
  - [ ] Implement rate-limiting middleware (max 5 tickets per student per day).
- [ ] **Step 6:**
  - [ ] Deploy backend to Render/Railway; set up production environment secrets.
  - [ ] Monitor database connection health and error logs during live campus pilot.

---

### 4.2. Pragyan — Frontend Lead & PWA Architect
- [ ] **Step 1:**
  - [ ] Scaffold React 18 + Vite frontend with Tailwind CSS and Framer Motion.
  - [ ] Configure `vite-plugin-pwa` with `manifest.webmanifest` (app icons, theme color, standalone mode).
  - [ ] Set up React Router v6 with public landing page (`/`), public auth (`/login`), and Role-Based Route Guards (`<ProtectedRoute role="student" />`).
  - [ ] Setup code splitting (`React.lazy`) so the animated landing page and dashboards are decoupled from the core student shell.
  - [ ] Configure global Axios / Fetch client with automatic Bearer token injection and 401 redirect.
- [ ] **Step 3:**
  - [ ] Architect student state management (Zustand or React Context) for ticket caching.
  - [ ] Implement Cloudinary direct photo upload / stream handler on the frontend.
  - [ ] Review Gourav's animated landing page sections and student ticket forms.
  - [ ] Profile animation performance (ensure 60fps on low-end Android mobile devices).
  - [ ] Test PWA "Add to Home Screen" on both Android (Chrome) and iOS (Safari).
- [ ] **Step 4:**
  - [ ] Build Staff Department Queue screen (`/staff/queue`) with status filtering tabs (`OPEN`, `ASSIGNED`, `IN_PROGRESS`).
  - [ ] Build Ticket Action Drawer for staff to claim tickets and update status with technician notes.
  - [ ] Build HOD Analytics Dashboard (`/admin/dashboard`) with red visual badges for overdue tickets (> 48h).
  - [ ] Implement "Download Monthly Report (CSV)" button with client-side blob download trigger.
- [ ] **Step 5:**
  - [ ] Build global 404, 500 error boundaries and offline indicator banner.
  - [ ] Implement in-app notification center bell icon with unread badge count.
- [ ] **Step 6:**
  - [ ] Deploy frontend PWA to Vercel/Netlify with custom domain or DRIEMS staging URL.
  - [ ] Supervise pilot user sessions and collect UI/UX feedback.

---

### 4.3. SK (1st Year) — Junior Backend & QA / Integration Engineer
*(Mentored by Ankit)*

- [ ] **Step 1:**
  - [ ] Write and verify PostgreSQL DDL migration scripts for all 6 tables (`users`, `departments`, `ticket_categories`, `tickets`, `ticket_comments`, `notifications`).
  - [ ] Create `seed.sql` containing 5 departments, 15 categories, 3 staff, 1 HOD, and 1 demo student.
  - [ ] Verify local database seeding using `psql` or pgAdmin.
  - [ ] Test `POST /auth/login` endpoint using Postman and document test credentials.
- [ ] **Step 2:**
  - [ ] Implement Zod input validation schemas for `POST /tickets`, `POST /tickets/:id/comments`, and `POST /tickets/:id/reopen`.
  - [ ] Write `ticket_comments` and `reopen` repository queries under Ankit's supervision.
  - [ ] Build and export a complete Postman Collection covering all ticket CRUD and routing scenarios.
- [ ] **Step 3:**
  - [ ] Assist with multipart/form-data upload testing for photo attachments.
  - [ ] Test edge cases: ticket title too short, invalid category ID, missing room number.
- [ ] **Step 4:**
  - [ ] Write backend unit tests for the 5-ticket daily rate limiter.
  - [ ] Verify that staff can only see tickets belonging to their own department.
- [ ] **Step 5:**
  - [ ] Design clean, mobile-responsive HTML email templates for:
    - Ticket Created Confirmation
    - Ticket Status Update
    - 48-Hour SLA Overdue Alert
  - [ ] Test Nodemailer sending using Gmail test accounts or Ethereal test inbox.
- [ ] **Step 6:**
  - [ ] Monitor incoming pilot tickets in database for schema or routing anomalies.
  - [ ] (Week 4 Cross-training): Pair with Gourav to build a new frontend modal or widget.

---

### 4.4. Gourav (1st Year) — Junior Frontend & UI/UX Engineer
*(Mentored by Pragyan)*

- [ ] **Step 1:**
  - [ ] Set up base Tailwind CSS theme (DRIEMS brand colors, accessible typography, button variants).
  - [ ] Build reusable UI components: `<Button />`, `<Input />`, `<Card />`, `<Badge />`, `<Spinner />`.
  - [ ] Build clean, mobile-friendly Login Screen (`/login`) with toggle password visibility.
  - [ ] Open PR for Login Screen (keeping under 300 lines) and address Pragyan's review feedback.
- [ ] **Step 2:**
  - [ ] Build category selector dropdown component pre-fetching from `GET /categories`.
  - [ ] Build room input and problem description textarea with character counters.
  - [ ] Build Sticky Navigation Bar with smooth blur background, mobile hamburger drawer, and section anchors (`#home`, `#about`, `#categories`, `#contact`).
- [ ] **Step 3:**
  - [ ] **Build Animated Landing Page (`/`):**
    - [ ] **Hero Section (`#home`):** Staggered headline animations, dual CTA buttons ("Report a Problem", "Track Ticket"), floating animated ticker cards (`[⚡ Resolved]`, `[📶 Wi-Fi restored]`), and animated metric counters (540+ Resolved, <18h Avg SLA, 98.4% Satisfaction).
    - [ ] **About Section (`#about`):** Interactive 3-step problem resolution flow (`1. Snap & Submit` -> `2. Auto-Routed` -> `3. Fixed & Verified`) and 48-hour SLA guarantee card.
    - [ ] **Category Showcase (`#categories`):** Interactive cards with hover zoom displaying target department routing tags.
    - [ ] **Contact & Support Section (`#contact`):** Inquiry form, physical office location card (Admin Block, Room 104), emergency safety hotline pill, and animated FAQ accordion.
  - [ ] Build "Report a Problem" screen (`/tickets/new`) with photo capture/upload preview and remove button.
  - [ ] Build "My Tickets" list screen (`/my-tickets`) with status badges (Green = Resolved, Yellow = In Progress, Blue = Open).
  - [ ] Build Ticket Detail view (`/tickets/:id`) featuring the visual lifecycle stepper (`OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED`).
  - [ ] Build "Reopen Ticket" dialog prompt for students when an issue is not solved.
- [ ] **Step 4:**
  - [ ] Assist Pragyan in styling the HOD dashboard cards and overdue alert rows with red highlighting.
  - [ ] Style the Notification dropdown panel and unread item indicator.
- [ ] **Step 5:**
  - [ ] Add field-level validation error messages to all student forms.
  - [ ] Build responsive Empty State placeholders (e.g., "No tickets filed yet!").
- [ ] **Step 6:**
  - [ ] Conduct mobile usability walkthrough with 5 DRIEMS batchmates; record bugs in issue tracker.
  - [ ] (Week 4 Cross-training): Pair with SK to write a backend endpoint test or controller function.

---

## 5. Daily & Weekly Team Cadence

```
+--------------------+-----------------------------------------------------+
| Cadence            | Agenda & Focus                                      |
+--------------------+-----------------------------------------------------+
| Daily Standup      | 1. What did I complete yesterday?                   |
| (15 mins on Discord| 2. What am I building today?                        |
|  or WhatsApp)      | 3. Are there any blockers (>4 hours)?               |
+--------------------+-----------------------------------------------------+
| Weekly Sprint      | 1. Review milestone against Roadmap Step (1 to 6).  |
| Review & Demo      | 2. Live demo of working code on phone and desktop.  |
| (Every Saturday)   | 3. Merge approved PRs and plan next week's pairing. |
+--------------------+-----------------------------------------------------+
```
