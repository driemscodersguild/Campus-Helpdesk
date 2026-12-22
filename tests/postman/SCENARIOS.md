# Ticket-CRUD & Routing — Postman Scenarios Handoff (to SK)

> **From:** Ankit (backend) · **For:** SK (backend testing) · **Covers:** docs/10 §5.1 Step 2 acceptance — *"created ticket lands in correct dept queue"*.
> SK owns the collection itself (docs/10 §5.3); this file defines the requests, payloads, and expected results to encode. Export the final collection + environment to `tests/postman/` (docs/10 §5.3 Step 2).

## Environment

| Variable | Value |
|---|---|
| `base_url` | `http://localhost:5000/api/v1` |
| Seed password (all demo accounts) | `Driems@2026` |

Accounts: `aman.student@driems.edu.in` (student), `ramesh.it@driems.edu.in` (staff, IT), `bikash.maint@driems.edu.in` (staff, Maintenance), `hod@driems.edu.in` (hod). Category IDs: `2` = IT Department, `5` = Maintenance.

## A. Auth smoke (docs/10 §5.3 Step 1)

| # | Request | Expect |
|---|---|---|
| A1 | `POST /auth/login` student / staff / HOD | 200, `data.token`, payload role matches |
| A2 | `GET /auth/me` valid / missing / garbage token | 200 / 401 / 401 |
| A3 | Login wrong password, unknown email | 401/400, **identical shape** — no user-enumeration hint |

## B. Ticket create + auto-routing (core acceptance)

| # | Request | Expect |
|---|---|---|
| B1 | `GET /categories` | 200, 15 categories, each with `departmentId` |
| B2 | `POST /tickets` `{title ≥5, description, room, categoryId: 2}` | **201**, `ticketCode`, `status: OPEN`; **DB: `department_id = 2` (IT)** |
| B3 | Same with `categoryId: 5` | **201**, routed to Maintenance |
| B4 | Safety category (name contains safety/fire/emergency) | 201, `priority: CRITICAL`, `isEscalated: true` |
| B5 | Bad payload: title 3 chars / missing room / bad category | **400**, `error.code = VALIDATION_ERROR` or `INVALID_CATEGORY`, `details[]` present |
| B6 | 6th ticket same student same day (after 5 creates) | **429**, standard envelope; rejected B5/413 requests must **not** consume quota |

## C. Read access & ownership

| # | Request | Expect |
|---|---|---|
| C1 | `GET /tickets` as student | 200, **own tickets only** |
| C2 | `GET /tickets/:id` owner | 200, includes comments array |
| C3 | `GET /tickets/:id` other student's ticket | **403** |
| C4 | `POST /tickets/:id/comments` owner/staff-of-dept | 201, other party notified (notification row) |
| C5 | `POST /tickets/:id/reopen` by stranger student | 403 |

## D. State machine (docs/03 §2.1)

| # | Request | Expect |
|---|---|---|
| D1 | Legal chain `OPEN → ASSIGNED → IN_PROGRESS → RESOLVED` (staff/hod only) | 200 each step |
| D1b | Try to set `CLOSED` via `PATCH /tickets/:id/status` | **400 VALIDATION_ERROR** — the status enum accepts only `ASSIGNED`/`IN_PROGRESS`/`RESOLVED` (no API sets `CLOSED` yet; seed it via SQL to test D2) |
| D2 | `CLOSED → REOPENED` by student (reason ≥ 10 chars, SQL-seeded CLOSED row) | **200** (docs/06 §4.5) |
| D3 | Illegal: `OPEN → RESOLVED`, `RESOLVED → ASSIGNED`, `CLOSED → IN_PROGRESS` | **409**, `ILLEGAL_TRANSITION`-style code |
| D4 | `REOPENED → IN_PROGRESS` by staff | 200 |

## E. Staff queue & isolation (docs/10 §5.1 Step 2)

| # | Request | Expect |
|---|---|---|
| E1 | `GET /staff/tickets?status=OPEN` IT staff | 200, **IT dept tickets only** |
| E2 | `PATCH /tickets/:id/status` claim + status (staff/hod) | 200, assignee set, status moved |
| E3 | Maintenance staff reads/patches an IT ticket | **403** |
| E4 | Student/anonymous hits `/staff/tickets` | 401/403 |

## F. HOD & notifications

| # | Request | Expect |
|---|---|---|
| F1 | `GET /admin/tickets` HOD | 200, campus-wide summary + overdue (>48h) flags |
| F2 | `GET /admin/tickets` / `/admin/reports/monthly` as staff or student | **403** |
| F3 | `GET /notifications` | 200, `unreadCount` + list |
| F4 | `PATCH /notifications/:id/read` | 200, unread count decrements |

## G. Uploads (docs/10 §5.1 Step 3)

| # | Request | Expect |
|---|---|---|
| G1 | `POST /tickets` multipart, valid image ≤5MB | 201, `photoUrl` https Cloudinary URL |
| G2 | File >5MB | **413** `PHOTO_TOO_LARGE` |
| G3 | Non-image (`.txt`) | **415** `INVALID_FILE_TYPE` |
| G4 | No file / JSON body | passes through — normal 201/422 (multer ignores non-multipart) |

## H. SLA + email (docs/10 §5.1 Step 5 acceptance)

| # | Request | Expect |
|---|---|---|
| H1 | Seed ticket, backdate `created_at` 49h, run `slaWatcher.sweep()` | `is_escalated = TRUE`, `escalated_at` set, `ESCALATION` notification for HOD + dept staff |
| H2 | Same sweep with SMTP (Ethereal inbox per docs/11) | `[OVERDUE ESCALATION]` mail to HOD + dept lead |
| H3 | Any status change with SMTP configured | student receives `Update on Ticket #...: STATUS`; SMTP down → API still 200 (fire-and-forget) |

## Notes

- All errors must use the standard envelope `{ success: false, error: { code, message, details } }`.
- Clean up created tickets/notifications after runs (dev DB is shared).
- Never commit real credentials; `.env` stays git-ignored.
