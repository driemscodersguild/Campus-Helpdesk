# Campus Helpdesk (DRIEMS University)

> A centralized Progressive Web Application (PWA) where students report broken facilities on campus and watch them get fixed. Built for real DRIEMS students, staff, and administration.

---

## ⚡ 10-Day Sprint Deadline & Timeline

- **Sprint Start:** November 30, 2026
- **Final Delivery Deadline:** **10 Days (Hard Deadline: December 10, 2026)**
- **Status (Dec 22, 2026):** deadline passed; work continued. **Backend Steps 1–5 delivered** (incl. CI + ESLint); **frontend at Step 1 scaffold**; **deployment pending**. Live tracking: [docs/10](docs/10-team-tasks-and-roadmap.md).
- **Sprint Schedule:**
  - **Days 1–2 (Nov 30 – Dec 01) [Step 1]:** Project setup, Auth (JWT/RBAC), Master Seed Data (5 depts, 15 categories), Animated Landing Page.
  - **Days 3–4 (Dec 02 – Dec 03) [Step 2]:** Ticket backend, auto-routing engine, state machine, comments, reopen API.
  - **Days 5–6 (Dec 04 – Dec 05) [Step 3]:** Student mobile screens, photo uploads to Cloudinary, ticket detail stepper.
  - **Days 7–8 (Dec 06 – Dec 07) [Step 4]:** Staff queue, HOD dashboard with overdue highlight (red), monthly CSV export.
  - **Day 9 (Dec 08) [Step 5]:** Email notifications (Nodemailer), 48-hour SLA cron watcher, 5-ticket/day rate limiter.
  - **Day 10 (Dec 09 – Dec 10) [Step 1–5 Review]:** Final testing, bug fixes, and project demo.

---

## The Problem

Broken projector, dead Wi-Fi, leaking tap: nobody tracks them. Students tell a friend, who tells a teacher, and nothing happens. This project gives every problem an immutable **Ticket ID**, an accountable **Owner**, and a live **Status**.

---

## How It Works

1. **Student Reports:** A student logs in and clicks **Report a Problem**. They choose a category, enter title, description, room/location, and attach an optional photo.
2. **Auto-Routing:** The ticket lands in the right department queue automatically (Maintenance, IT Department, Admin Office, Electrical, etc.).
3. **Staff Claim & Fix:** Department staff claim the ticket, update status (`IN_PROGRESS`, `RESOLVED`), and add notes. The student is emailed at every change.
4. **HOD Oversight:** The Head of Department (HOD) monitors all open tickets, overdue tickets (> 48h in `OPEN`/`ASSIGNED`) highlighted in red, and exports monthly CSV reports.
5. **Deterministic Status Flow:** (mirrors `ALLOWED_TRANSITIONS` in `server/src/services/ticket.service.js` — escalation is an `is_escalated` **flag**, not a status; no API path sets `CLOSED` yet, see [docs/02 §3](docs/02-high-level-design.md))
   ```
   OPEN ⇄ ASSIGNED ⇄ IN_PROGRESS → RESOLVED → CLOSED
                 ↑               ↓           |
                 +--- REOPENED ←-+-----------+
   ```
6. **48-Hour SLA Breach:** Any ticket staying in `OPEN` or `ASSIGNED` for 48 hours automatically alerts supervisors and the HOD.

---

## Tech Stack

- **Frontend:** React 18 + Vite (configured as a mobile-first PWA)
- **Backend:** Node.js + Express (REST API)
- **Database:** NeoDB PostgreSQL (6 normalized tables with relational integrity)
- **Authentication:** JWT + Role-Based Access Control (`student`, `staff`, `hod`)
- **Photos:** Cloudinary Free Tier (server-mediated upload stream via `POST /tickets` multipart; image transformations pending)
- **Email:** Nodemailer + Gmail SMTP (transactional alerts)

---

## Engineering Team & Roles

The project is built by a 4-person team. Each member owns one track and works independently.

| Member | Role | Core Ownership |
| :--- | :--- | :--- |
| **Ankit** | Backend Development | Database Engine, Auth & RBAC Core, 48h SLA Cron Engine, API Routing |
| **Pragyan** | Frontend Development | React PWA Shell, Service Worker, Staff Queue, HOD Dashboard, CSV Export, Animation Architecture |
| **SK** | Backend Testing & QA | PostgreSQL Seed Scripts (5 Depts, 15 Categories), Zod Validation, Postman Collection, Email Testing |
| **Gourav** | Frontend Testing & UI/UX | Animated Landing Page (Home, About, Contact), Tailwind Design System, Student Forms, Ticket Stepper UI, Mobile Usability Testing |

---

## Project Documentation

Complete engineering, design, and operational documents are available in the [`docs/`](docs/README.md) directory:

1. [01. Project Introduction](docs/01-introduction.md) — Problem statement, background, stakeholders, and scope.
2. [02. High-Level Design (HLD)](docs/02-high-level-design.md) — System context, end-to-end journey, state machine, and auto-routing matrix.
3. [03. Low-Level Design (LLD)](docs/03-low-level-design.md) — Layered architecture, transition validators, 48h SLA cron engine, and Cloudinary pipeline.
4. [04. System Architecture](docs/04-system-architecture.md) — PWA offline caching, network perimeter, and free-tier quotas.
5. [05. Database Design & Seeds](docs/05-database-design.md) — Full ER diagram, 6-table DDL schema, performance indexes, and seed scripts.
6. [06. REST API Specification](docs/06-api-specification.md) — Complete REST contracts for auth, tickets, queues, HOD reports, and notifications.
7. [07. Wireframes & UI Flow](docs/07-wireframes-and-ui-flow.md) — Wireframes and layouts for the Animated Landing Page (Home, About, Contact), Student PWA, Staff Queue, and HOD Dashboard.
8. [08. Security & Performance](docs/08-security-and-performance.md) — RBAC route guards, rate limiting (5/day), Zod validation, and DB indexing.
9. [09. Team Rules & Git Workflow](docs/09-rules-and-workflow.md) — PR rules (< 300 lines, 1 review), CI gates, `.env` policy, git branch commands, and review culture.
10. [10. Team Tasks & Roadmap](docs/10-team-tasks-and-roadmap.md) — Member-wise TODO checklists for Ankit, Pragyan, SK, and Gourav across Steps 1–5.
11. [11. Testing & Learning Guide](docs/11-testing-resources-guide.md) — Practical testing tutorials and code examples for SK (Backend testing/Postman) and Gourav (Frontend testing/DevTools/Lighthouse).
12. [12. Project Structure Guide](docs/12-project-structure-guide.md) — Folder layout for `server/` and `client/`, module responsibilities, and file-placement rules.

---

## Quick Start

```bash
# Backend (REST API on :5000)
cd server
cp .env.example .env      # fill DATABASE_URL + JWT_SECRET (never commit .env)
npm install
npm run migrate           # applies schema.sql + seed.sql (5 depts, 15 categories, 5 demo users)
npm run dev               # nodemon server.js

# Frontend (Vite dev server on :5173, proxies /api → :5000)
cd ../client
cp .env.example .env
npm install
npm run dev
```

- **API base URL (local):** `http://localhost:5000/api/v1` · **Health check:** `GET /health`
- **Demo login:** `aman.student@driems.edu.in` / `Driems@2026` (all seed accounts share this password)
- **CI:** every PR runs `npm run lint` + an app-load smoke test (`.github/workflows/ci.yml`) — see [docs/09 §4](docs/09-rules-and-workflow.md).

---

## Strict Engineering Rules (Mandatory for Developers & AI Agents)

See full specification in [docs/09-rules-and-workflow.md](docs/09-rules-and-workflow.md):

1. **Main Branch Protection:** Nobody pushes directly to `main`. All work must be done on isolated branches (`feature/*`, `fix/*`).
2. **Strict PR Size Limit:** Every Pull Request must be **strictly under 300 changed lines** ($\Delta = \text{Insertions} + \text{Deletions} < 300$). Large tasks must be split into sub-PRs.
3. **Merge Strategy:** **Squash and Merge ONLY**. Never create standard merge commits.
4. **Immediate Cleanup:** Delete feature branches immediately after merging (both locally and on GitHub).
5. **Zero Credentials in Git:** Never commit `.env`, passwords, or API keys. Commit only `.env.example`.
6. **Rate Limiting:** Ticket creation is strictly limited to **5 tickets per student per calendar day**.
7. **Role Verification (RBAC):** Every protected endpoint must check user roles (`student`, `staff`, `hod`).
8. **The 4-Hour Blocker Rule:** Stuck on a bug for more than 4 hours? Escalate to senior mentors (Ankit / Pragyan) immediately.
