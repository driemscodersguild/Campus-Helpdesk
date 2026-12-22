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
├── .github/
│   └── workflows/ci.yml              # CI gate: server lint + app-load smoke (docs/09 §4)
├── tests/
│   └── postman/
│       └── SCENARIOS.md              # Postman scenario handoff to SK (docs/10 §5.3)
├── docs/                             # Design & planning docs (existing 01–11 + this guide)
│   ├── README.md                     # Documentation index & reading paths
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
│   ├── package.json                  # react, react-router-dom, zustand, axios, framer-motion
│   ├── vite.config.js                # Vite + vite-plugin-pwa (manifest generated at build) + proxy
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx                  # React entry point ⚠ imports ./App.jsx (pending — blocks build)
│       ├── index.css                 # Tailwind directives + base styles
│       ├── api/
│       │   ├── axiosInstance.js      # Base URL + JWT interceptor + 401 logout ✅
│       │   └── endpoints.js          # API path constants ✅ (partial: missing mark-read + CSV)
│       ├── state/
│       │   └── authStore.js          # Zustand: session, token, logout (persisted) ✅
│       ├── utils/
│       │   └── helpers.js            # formatDate, statusColor, roleLabel ✅
│       ├── App.jsx                   # Route shell (public + protected + role guards) ⏳ planned
│       ├── components/               # ⏳ planned: common/, landing/, student/, staff/, hod/
│       ├── pages/                    # ⏳ planned: LandingPage, Login, ReportTicket,
│       │                             #   MyTickets, StaffQueue, HODDashboard
│       ├── routes/                   # ⏳ planned: PrivateRoute, RoleGuard, AppRoutes
│       ├── state/ticketStore.js      # ⏳ planned: tickets cache, notification badge
│       └── assets/                   # ⏳ planned: images, icons
│   # Note: there is NO client/public/ yet — manifest.webmanifest is defined inline in
│   # vite.config.js and generated at build; icons /icon-192.png, /icon-512.png are pending.
├── server/                           # Node.js + Express (Backend)
│   ├── .env.example                  # DATABASE_URL, JWT_SECRET, CLOUDINARY_*, SMTP_*
│   ├── .gitignore                    # node_modules, .env, logs
│   ├── eslint.config.js              # ESLint v9 flat config (CI gate, docs/09 §4)
│   ├── package.json                  # express, pg, zod, cloudinary, nodemailer, node-cron, etc.
│   ├── server.js                     # Entry point (HTTP listener + SLA cron start/stop + graceful shutdown)
│   └── src/
│       ├── app.js                    # Express app config (helmet, CORS, route mounting under /api/v1)
│       ├── config/
│       │   ├── db.js                 # pg.Pool connection to PostgreSQL
│       │   ├── cloudinary.js         # Cloudinary upload config
│       │   ├── mailer.js             # Nodemailer Gmail SMTP transporter
│       │   └── constants.js          # Status enums, role names, SLA interval, API_PREFIX
│       ├── routes/
│       │   ├── auth.routes.js        # POST /auth/login (rate-limited), GET /auth/me
│       │   ├── category.routes.js    # GET /categories
│       │   ├── ticket.routes.js      # Ticket create/list/detail, status, comments, reopen
│       │   ├── staff.routes.js       # GET /staff/tickets (department queue)
│       │   ├── admin.routes.js       # GET /admin/tickets (HOD dashboard)
│       │   ├── report.routes.js      # GET /admin/reports/monthly (+ /csv)
│       │   └── notification.routes.js # Notification list, mark-as-read
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── ticket.controller.js
│       │   ├── staff.controller.js
│       │   ├── admin.controller.js
│       │   ├── category.controller.js
│       │   ├── notification.controller.js
│       │   └── report.controller.js
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── ticket.service.js     # create/list/detail/status/comments/reopen + 5/day quota
│       │   ├── routing.service.js    # Category → department auto-routing
│       │   ├── notification.service.js
│       │   └── email.service.js      # Nodemailer transactional templates
│       ├── repositories/
│       │   ├── user.repo.js          # Direct SQL queries for users
│       │   ├── ticket.repo.js        # Direct SQL queries for tickets
│       │   ├── department.repo.js    # Direct SQL queries for departments
│       │   ├── category.repo.js      # Direct SQL queries for categories
│       │   ├── notification.repo.js  # Direct SQL queries for notifications
│       │   └── report.repo.js        # Monthly report aggregations
│       ├── middlewares/
│       │   ├── auth.middleware.js    # JWT validation & attach user to req
│       │   ├── role.middleware.js    # RBAC guards (student, staff, hod)
│       │   ├── validate.middleware.js # Zod schema validation (body/query/params)
│       │   ├── loginRateLimiter.middleware.js # 10 logins / 15min / IP
│       │   ├── upload.middleware.js  # Multer memory buffer (photo, 5MB, magic-byte sniff)
│       │   └── errorHandler.middleware.js # Centralized JSON error envelope
│       ├── cron/
│       │   └── slaWatcher.job.js     # node-cron: boot sweep + every 30 min, 48h overdue monitor
│       ├── db/
│       │   ├── schema.sql            # 6-table DDL + indexes (docs/05 §2-3)
│       │   ├── seed.sql              # 5 depts, 15 categories, 5 demo users (docs/05 §4)
│       │   └── migrate.js            # Idempotent applier (npm run migrate)
│       └── utils/
│           ├── token.util.js         # JWT sign / verify
│           ├── response.util.js      # Standard success/error envelope builders
│           ├── validation.schemas.js # Zod validation schemas (all inputs)
│           └── csvExporter.util.js   # CSV generation for HOD reports
```

---

## 2. Backend Layered Pattern (Controller → Service → Repository)

Every request flows through these layers to keep concerns isolated and testable:

```
HTTP Request
    ↓
routes/*.routes.js          ← Route definition + middleware (auth, role, validation, login rate-limit, upload)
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

> **Status:** the items below are the target design. Implemented today: `main.jsx`, `index.css`, `api/axiosInstance.js`, `api/endpoints.js` (partial), `state/authStore.js`, `utils/helpers.js`. Router, pages, components, `ticketStore`, and PWA assets are pending (docs/10 §5.2).

- **PWA shell** configured in `vite.config.js` with `vite-plugin-pwa` — `manifest.webmanifest` is **generated at build** (no `public/` dir yet; icon assets pending).
- **Offline-first** static assets via Workbox; API requests use NetworkFirst caching.
- **Routing:** React Router v6 with `PrivateRoute` (auth) and `RoleGuard` (RBAC) *(planned)*.
- **State:** Zustand (`authStore` persisted to localStorage; `ticketStore` for cache — planned).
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
VITE_API_URL=http://localhost:5000/api/v1
VITE_APP_NAME=DRIEMS Campus Helpdesk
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
# Backend
cd server
cp .env.example .env     # fill DATABASE_URL, JWT_SECRET (+ optional CLOUDINARY_*, SMTP_*)
npm install
npm run migrate          # idempotent: applies schema.sql + seed.sql (docs/05)
npm run dev              # nodemon server.js on :5000 (npm start for plain node)
npm run lint             # CI gate — must pass before opening a PR (docs/09 §4)

# Frontend (new terminal)
cd ../client
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev              # Vite dev server on :5173, proxies /api to :5000
# NOTE: npm run build currently fails until App.jsx + PWA icons land (docs/10 §5.2)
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
