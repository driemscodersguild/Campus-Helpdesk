# 12. Project Structure Guide

> Final project layout for Campus Helpdesk. This document is the single source of truth for the repository structure used during the 10-day sprint (Nov 30 – Dec 10, 2026).

---

## 1. High-Level Architecture

**NOT a monolith. NOT microservices.**

The system is a **decoupled client–server application** inside a single repository:

- **Frontend** (`client/`) — React 18 + Vite PWA, deployed to Vercel / Netlify
- **Backend** (`server/`) — Node.js + Express REST API, deployed to Render / Railway
- **Database** — External managed PostgreSQL (Render / Neon / Supabase), not stored in the repo

The frontend and backend are independent codebases. They communicate over **HTTPS / REST API + JWT Bearer token**.

```
campus-helpdesk/                      # Root repository
├── .gitignore                        # Root gitignore (node_modules, .env, dist, etc.)
├── README.md                         # Project overview & sprint timeline
├── docs/                             # Design & planning docs (existing 01–11 + this guide)
│   ├── 01-introduction.md
│   ├── 02-high-level-design.md
│   ├── 03-low-level-design.md
│   ├── 04-system-architecture.md
│   ├── 05-database-design.md
│   ├── 06-api-specification.md
│   ├── 07-wireframes-and-ui-flow.md
│   ├── 08-security-and-performance.md
│   ├── 09-rules-and-workflow.md
│   ├── 10-team-tasks-and-roadmap.md
│   ├── 11-testing-resources-guide.md
│   └── 12-project-structure-guide.md # <-- this file
├── client/                           # React 18 + Vite PWA (Frontend)
│   ├── .env.example                  # VITE_API_URL, VITE_APP_NAME (never commit .env)
│   ├── .gitignore                    # node_modules, .env, dist, .vscode, etc.
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                # Vite + PWA plugin + proxy to localhost:5000
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── public/
│   │   ├── manifest.webmanifest      # PWA manifest (standalone, icons)
│   │   └── sw.js                     # Service worker (offline cache)
│   └── src/
│       ├── main.jsx                  # React entry point
│       ├── App.jsx                   # Route shell (public + protected + role guards)
│       ├── index.css                 # Tailwind directives + base components
│       ├── api/
│       │   ├── axiosInstance.js      # Base URL + JWT interceptor + 401 logout
│       │   └── endpoints.js          # All API path constants
│       ├── components/
│       │   ├── common/               # Button, Navbar, etc.
│       │   ├── landing/              # Animated Hero section
│       │   ├── student/              # ReportForm
│       │   ├── staff/                # QueueCard
│       │   └── hod/                  # OverdueBadge
│       ├── pages/
│       │   ├── LandingPage.jsx       # Public animated landing page
│       │   ├── Login.jsx             # Public auth page
│       │   ├── ReportTicket.jsx      # Protected: student reports issue
│       │   ├── MyTickets.jsx         # Protected: student tracks tickets
│       │   ├── StaffQueue.jsx        + Protected: staff department queue
│       │   └── HODDashboard.jsx      + Protected: HOD oversight dashboard
│       ├── routes/
│       │   ├── PrivateRoute.jsx      # JWT auth guard
│       │   ├── RoleGuard.jsx         # RBAC guard (student / staff / hod)
│       │   └── AppRoutes.jsx         # Route path constants
│       ├── state/
│       │   ├── authStore.js          # Zustand: session, token, logout (persisted)
│       │   └── ticketStore.js        # Zustand: tickets cache, notification badge
│       ├── utils/
│       │   └── helpers.js            # formatDate, statusColor, roleLabel
│       └── assets/                   # Images, icons
├── server/                           # Node.js + Express (Backend)
│   ├── .env.example                  # DATABASE_URL, JWT_SECRET, CLOUDINARY_*, SMTP_*
│   ├── .gitignore                    # node_modules, .env, logs
│   ├── package.json                  # express, pg, zod, cloudinary, nodemailer, node-cron, etc.
│   ├── server.js                     # Entry point (HTTP listener + graceful shutdown)
│   └── src/
│       ├── app.js                    # Express app config (middleware, route mounting)
│       ├── config/
│       │   ├── db.js                 # pg.Pool connection to PostgreSQL
│       │   ├── cloudinary.js         # Cloudinary upload config
│       │   ├── mailer.js             # Nodemailer Gmail SMTP transporter
│       │   └── constants.js          # Status enums, role names, SLA interval
│       ├── routes/
│       │   ├── auth.routes.js        # POST /auth/login, /auth/register, GET /auth/me
│       │   ├── ticket.routes.js      # Ticket CRUD, comments, reopen
│       │   ├── staff.routes.js       # Queue, claim, status update
│       │   ├── admin.routes.js       # HOD dashboard, CSV export
│       │   └── notification.routes.js # Notification list
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── ticket.controller.js
│       │   ├── staff.controller.js
│       │   ├── admin.controller.js
│       │   └── notification.controller.js
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── ticket.service.js
│       │   ├── routing.service.js    # Category → department auto-routing
│       │   ├── notification.service.js
│       │   ├── email.service.js      # Nodemailer transactional templates
│       │   └── report.service.js     # Monthly CSV export logic
│       ├── repositories/
│       │   ├── user.repo.js          # Direct SQL queries for users
│       │   ├── ticket.repo.js        # Direct SQL queries for tickets
│       │   ├── department.repo.js    # Direct SQL queries for departments
│       │   ├── category.repo.js      # Direct SQL queries for categories
│       │   └── notification.repo.js  # Direct SQL queries for notifications
│       ├── middlewares/
│       │   ├── auth.middleware.js    # JWT validation & attach user to req
│       │   ├── role.middleware.js    # RBAC guards (student, staff, hod)
│       │   ├── rateLimiter.middleware.js # 5 tickets / student / day
│       │   ├── upload.middleware.js  # Multer memory buffer (photo, 5MB, image/*)
│       │   └── errorHandler.middleware.js # Centralized JSON error envelope
│       ├── cron/
│       │   └── slaWatcher.job.js     # node-cron: every 30 min, 48h overdue monitor
│       └── utils/
│           ├── token.util.js         # JWT sign / verify
│           ├── validation.schemas.js # Zod validation schemas (all inputs)
│           └── csvExporter.util.js   # CSV generation for HOD reports
```

---

## 2. Backend Layered Pattern (Controller → Service → Repository)

Every request flows through these layers to keep concerns isolated and testable:

```
HTTP Request
    ↓
routes/*.routes.js          ← Route definition + middleware (auth, role, rate limit, upload)
    ↓
controllers/*.controller.js ← HTTP request/response handling (req/res only, no business logic)
    ↓
services/*.service.js       ← Business logic, 3rd-party calls (Cloudinary, Nodemailer), orchestration
    ↓
repositories/*.repo.js      ← Direct SQL queries (pg.Pool), no business logic
    ↓
PostgreSQL
```

**Rules:**
- Controllers do **not** contain SQL or external API calls.
- Services do **not** handle `req`/`res` objects.
- Repositories only return raw rows; no HTTP logic.
- All responses use the standard envelope from LLD §2.6:
  - Success: `{ success: true, data, message }`
  - Error: `{ success: false, error: { code, message, details } }`

---

## 3. Frontend Structure (React 18 + Vite PWA)

- **PWA shell** configured in `vite.config.js` with `vite-plugin-pwa` + `manifest.webmanifest`.
- **Offline-first** static assets via Workbox; API requests use NetworkFirst caching.
- **Routing:** React Router v6 with `PrivateRoute` (auth) and `RoleGuard` (RBAC).
- **State:** Zustand (`authStore` persisted to localStorage, `ticketStore` for cache).
- **Styling:** Tailwind CSS + Framer Motion animations.
- **API layer:** Axios instance with automatic JWT injection and 401 → logout.

**Route map:**

| Path | Public? | Allowed Roles | Page |
|------|---------|---------------|------|
| `/` | Yes | All | LandingPage |
| `/login` | Yes | All | Login |
| `/report` | No | student | ReportTicket |
| `/my-tickets` | No | student | MyTickets |
| `/staff/queue` | No | staff, hod | StaffQueue |
| `/admin/dashboard` | No | hod | HODDashboard |

---

## 4. Environment Variables

Each app has its own `.env.example`. Developers copy to `.env` locally; **never commit real `.env`**.

**`client/.env.example`:**
```
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Campus Helpdesk
```

**`server/.env.example`:**
```
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_SECRET=replace_with_strong_secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
FRONTEND_URL=http://localhost:5173
```

---

## 5. Team Ownership (by folder)

| Team Member | Role | Primary Ownership |
|-------------|------|-------------------|
| **Ankit** | Backend Lead & System Architect | `server/` — DB, auth/RBAC, SLA cron, API routing, repositories |
| **Pragyan** | Frontend Lead & PWA Architect | `client/` — PWA shell, service worker, Staff queue, HOD dashboard |
| **SK** | Junior Backend & QA | `server/src/repositories/*`, seed scripts, Zod schemas, Postman collection |
| **Gourav** | Junior Frontend & UI/UX | `client/src/components/landing/*`, `client/src/pages/LandingPage.jsx`, Tailwind design |

---

## 6. Git & Workflow Rules (from docs/09)

- Nobody pushes to `main`.
- One task = one branch = one pull request (< 300 changed lines).
- One teammate approval before Squash and Merge.
- Secrets never committed; commit only `.env.example`.
- PR review culture: be kind and specific.

---

## 7. How to Start

```bash
# Root
cd campus-helpdesk

# Backend
cd server
cp .env.example .env
npm install
npm run dev        # or node server.js

# Frontend (new terminal)
cd ../client
cp .env.example .env
npm install
npm run dev        # Vite dev server on :5173, proxies /api to :5000
```

---

## 8. Summary

| Question | Answer |
|----------|--------|
| Is it a monolith? | No — frontend and backend are separate deployable apps |
| Is it microservices? | No — backend is a single Express app (layered, not split into services) |
| Where is the DB? | External PostgreSQL; connection string in `server/.env` |
| Where are secrets? | `.env` locally; `.env.example` committed only |
| Who owns what? | Ankit → server, Pragyan → client, SK → repo/seeds/tests, Gourav → UI/landing |
