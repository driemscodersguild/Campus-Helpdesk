# Campus Helpdesk (DRIEMS University)

> A centralized Progressive Web Application (PWA) where students report broken facilities on campus and watch them get fixed. Built for real DRIEMS students, staff, and administration.

---

## The Problem
Broken projector, dead Wi-Fi, leaking tap: nobody tracks them. Students tell a friend, who tells a teacher, and nothing happens. This project gives every problem an immutable **Ticket ID**, an accountable **Owner**, and a live **Status**.

---

## How It Works
1. **Student Reports:** A student logs in and clicks **Report a Problem**. They choose a category, enter title, description, room/location, and attach an optional photo.
2. **Auto-Routing:** The ticket lands in the right department queue automatically (Maintenance, IT Department, Admin Office, Electrical, etc.).
3. **Staff Claim & Fix:** Department staff claim the ticket, update status (`IN_PROGRESS`, `RESOLVED`), and add notes. The student is emailed at every change.
4. **HOD Oversight:** The Head of Department (HOD) monitors all open tickets, overdue tickets (> 48h in `OPEN`/`ASSIGNED`) highlighted in red, and exports monthly CSV reports.
5. **Deterministic Status Flow:**
   ```
   OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
     ^                                   |
     +-------------- REOPENED <----------+
   ```
6. **48-Hour SLA Breach:** Any ticket staying in `OPEN` or `ASSIGNED` for 48 hours automatically alerts supervisors and the HOD.

---

## Tech Stack
- **Frontend:** React 18 + Vite (configured as a mobile-first PWA)
- **Backend:** Node.js + Express (REST API)
- **Database:** PostgreSQL (6 normalized tables with relational integrity)
- **Authentication:** JWT + Role-Based Access Control (`student`, `staff`, `hod`)
- **Photos:** Cloudinary Free Tier (direct image upload stream & transformations)
- **Email:** Nodemailer + Gmail SMTP (transactional alerts)
- **Hosting:** Render / Railway (Backend) & Vercel / Netlify (Frontend)

---

## Engineering Team & Roles
The project is built by a 4-person team pairing senior development leads with first-year students:

| Member | Role | Core Ownership | Mentor / Pair |
| :--- | :--- | :--- | :--- |
| **Ankit** | Backend Lead & System Architect | Database Engine, Auth & RBAC Core, 48h SLA Cron Engine, API Routing | Mentors SK |
| **Pragyan** | Frontend Lead & PWA Architect | React PWA Shell, Service Worker, Staff Queue, HOD Dashboard, CSV Export, Animation Architecture | Mentors Gourav |
| **SK** | Junior Backend & QA Engineer (1st Year) | PostgreSQL Seed Scripts (5 Depts, 15 Categories), Zod Validation, Postman Collection, Email Templates | Mentored by Ankit |
| **Gourav** | Junior Frontend & UI/UX Engineer (1st Year) | Animated Landing Page (Home, About, Contact), Tailwind Design System, Student Forms, Ticket Stepper UI | Mentored by Pragyan |

*Knowledge Rotation Rule:* From Week 4 onward, every area receives a second owner to ensure cross-functional knowledge sharing.

---

## Project Documentation

Complete engineering, design, and operational documents are available in the [`docs/`](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/README.md) directory:

1. [01. Project Introduction](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/01-introduction.md) — Problem statement, background, stakeholders, and scope.
2. [02. High-Level Design (HLD)](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/02-high-level-design.md) — System context, end-to-end journey, state machine, and auto-routing matrix.
3. [03. Low-Level Design (LLD)](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/03-low-level-design.md) — Layered architecture, transition validators, 48h SLA cron engine, and Cloudinary pipeline.
4. [04. System Architecture](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/04-system-architecture.md) — Deployment topology, PWA offline caching, network perimeter, and free-tier quotas.
5. [05. Database Design & Seeds](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/05-database-design.md) — Full ER diagram, 6-table DDL schema, performance indexes, and seed scripts.
6. [06. REST API Specification](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) — Complete REST contracts for auth, tickets, queues, HOD reports, and notifications.
7. [07. Wireframes & UI Flow](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/07-wireframes-and-ui-flow.md) — Wireframes and layouts for the Animated Landing Page (Home, About, Contact), Student PWA, Staff Queue, and HOD Dashboard.
8. [08. Security & Performance](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/08-security-and-performance.md) — RBAC route guards, rate limiting (5/day), Zod validation, and DB indexing.
9. [09. Team Rules & Git Workflow](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/09-rules-and-workflow.md) — PR rules (< 300 lines, 1 review), `.env` policy, git branch commands, and review culture.
10. [10. Team Tasks & Roadmap](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md) — Member-wise TODO checklists for Ankit, Pragyan, SK, and Gourav across Steps 1–6.

---

## Core Team Rules
- **Role Verification:** Every protected endpoint checks the user's role.
- **Rate Limit:** Ticket creation throttled to **5 per student per day**.
- **Input Validation:** Strict validation schemas on all inputs.
- **Secrets:** Never commit passwords or API keys. Use `.env` locally; commit only `.env.example`.
- **Git Hygiene:** Nobody pushes to `main`. One task = one branch = one pull request (< 300 changed lines), with 1 teammate approval before Squash and Merge.
- **Help Policy:** Stuck for more than half a day? Ask. Be kind and specific in code reviews.
