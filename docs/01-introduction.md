# Campus Helpdesk — Project Introduction

## 1. Executive Summary

**Campus Helpdesk** is a centralized, Progressive Web Application (PWA) designed and engineered specifically for the students, faculty, and administrative staff of **DRIEMS Campus**. 

In conventional campus setups, infrastructure failures—such as a non-functional classroom projector, interrupted Wi-Fi in computer labs, leaking restroom taps, or broken electrical fittings—suffer from lack of accountability. Reporting typically relies on informal, verbal chains: students notify a friend, who mentions it to a teacher, who may or may not reach maintenance staff. Consequently, issues linger for weeks without resolution or visibility.

Campus Helpdesk eliminates this bottleneck by digitizing the entire issue-lifecycle:
- **Every problem gets an immutable Ticket ID**
- **Every ticket is automatically assigned to a designated Department Queue**
- **Every ticket has an accountable staff owner and live status**
- **Students receive real-time email notifications on every status transition**
- **Department Heads (HODs) have continuous visibility into resolution velocity, overdue issues (highlighted in red), and monthly SLA reports**

---

## 2. Problem Statement

| Current State (Manual & Informal) | Target State (Campus Helpdesk PWA) |
| :--- | :--- |
| **Zero Tracking:** Verbal complaints are forgotten; no record of when an issue occurred. | **Auditable Lifecycle:** Every issue has a timestamped ticket with history logs and photos. |
| **No Department Routing:** Students do not know who fixes what (e.g., projector vs. electrical vs. network). | **Automated Routing:** Category selection immediately places tickets in the correct department queue. |
| **No Accountability:** Staff have no individual queue; no metric for issue resolution. | **Staff Ownership:** Tickets are claimed by staff, with explicit ownership and status updates. |
| **Silent Failures:** Tickets sit unaddressed indefinitely with zero student updates. | **48-Hour Auto-Escalation & SLA:** Tickets open or assigned for 48 hours alert supervisors automatically. |
| **Lack of Campus Metrics:** Management has no data on recurring failures or vendor quality. | **Monthly Analytics:** HOD reports highlight department performance and recurring bottlenecks. |

---

## 3. Core Objectives

1. **Empower DRIEMS Students:** Provide a mobile-first, friction-free PWA where a student can log in, snap a photo of a broken facility, provide room details, and submit a ticket in under 45 seconds.
2. **Automate Department Routing:** Map reported problem categories (e.g., Classroom Equipment, IT & Wi-Fi, Maintenance, Administration, Urgent Safety) to designated department queues without manual intervention.
3. **Transparent Communication:** Send automated email updates via Nodemailer/SMTP on key transitions: Ticket Logged, Claimed/Assigned, In Progress, Resolved, Closed, or Reopened.
4. **SLA Adherence & Escalation:** Automatically flag and alert supervisors/HODs when any ticket remains unresolved or unassigned beyond 48 hours.
5. **Data-Driven Administration:** Furnish HODs with actionable dashboards, overdue visual alerts, and monthly CSV export capabilities for data-backed campus upkeep decisions.

---

## 4. Key Stakeholders & Personas

```mermaid
flowchart TD
    subgraph Stakeholders
        S["Student (DRIEMS)"]
        ST["Staff / Technician"]
        HOD["Head of Department / Admin"]
    end

    S -->|Reports issue + tracks| Sys[Campus Helpdesk PWA]
    ST -->|Claims + works + updates| Sys
    HOD -->|Monitors SLAs + escalations + reports| Sys
```

### 4.1. DRIEMS Student
- **Role:** Reporter / End-User
- **Goals:** Quickly report campus issues from their smartphone, track resolution progress in real time, add follow-up notes, and reopen tickets if an issue was not fixed adequately.
- **Constraints:** Max 5 tickets per student per day to prevent spam; input validation enforced.

### 4.2. Department Staff / Technician
- **Role:** Problem Resolver / Queue Worker
- **Departments (seeded):** Maintenance, IT Department, Admin Office, Electrical Maintenance, Safety & Campus Security.
- **Goals:** View department-specific incoming queues, claim tickets, transition status (`IN_PROGRESS`, `RESOLVED`), and attach internal or public notes.

### 4.3. Head of Department (HOD) / Campus Administrator
- **Role:** Supervisor / Auditor
- **Goals:** Review campus-wide tickets, inspect overdue bottlenecks (highlighted in red if > 48h in `OPEN` or `ASSIGNED`), view safety-critical escalations immediately, and download monthly CSV analytics reports.

---

## 5. Technology Stack Summary

| Layer | Selected Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React (v18+) + Vite (PWA) | Ultra-fast build times, mobile-first responsive design, offline-capable service workers, "Add to Home Screen" capability on Android/iOS. *(scaffold + `vite-plugin-pwa` configured; pages/components pending — see docs/10 §5.2)* |
| **Backend** | Node.js + Express | Highly popular, lightweight non-blocking I/O, rapid API development, strong ecosystem for JSON and REST APIs. *(delivered — Steps 1–5)* |
| **Database** | PostgreSQL | Robust ACID-compliant relational database, perfect for foreign-key constraints across users, categories, departments, tickets, and comments. |
| **Authentication** | JWT (JSON Web Tokens) + RBAC | Stateless, secure authentication with fine-grained Role-Based Access Control (`student`, `staff`, `hod`). |
| **Photo Storage** | Cloudinary (Free Tier) | Scalable CDN-backed image uploads (server-mediated stream; transformations pending), responsive image delivery for issue evidence. |
| **Notifications** | Nodemailer + Gmail SMTP | Simple, zero-cost transactional email delivery for MVP status changes and supervisor alerts. |
| **Hosting** | Render / Railway (Backend) & Vercel / Netlify (Frontend) | Free-tier compatible cloud hosting with continuous deployment from Git. *(target — no deploy manifests in repo yet; CI runs lint + app-load smoke on every PR, docs/09 §4)* |

---

## 6. Project Scope, Timeline & 10-Day Sprint Deadline

- **Sprint Duration:** **10 Days** (Start: November 30, 2026 $\rightarrow$ Final Handover: December 10, 2026)
- **Hard Delivery Deadline:** **December 10, 2026**

> **Status note (as of December 22, 2026):** the original sprint window has passed and work continued past it. **Backend Steps 1–5 are delivered** (auth, tickets, staff/HOD, reports, email + SLA cron + rate limiting, CI, ESLint). **Frontend is at Step 1 scaffold** (`client/` has API layer + auth store; no pages/components yet — `App.jsx` blocker). **Deployment (Day 10) has not happened** — no Render/Vercel manifests in the repo. Track remaining work in docs/10 §5.2–5.4.

### Core Deliverables:
1. **System Specifications & Architecture:** Complete HLD, LLD, Database Schema, API Contracts, Wireframes, and Security & Performance guidelines.
2. **Phase 1–6 Engineering Roadmap (10 Days):**
   - **Days 1–2 (Nov 30 – Dec 01):** Repo init, Auth (JWT/RBAC), DB seed data (5 depts, 15 categories, 5 demo accounts), Animated Landing Page.
   - **Days 3–4 (Dec 02 – Dec 03):** Ticket backend with category auto-routing, status machine, comments, and reopen endpoint.
   - **Days 5–6 (Dec 04 – Dec 05):** Student mobile screens, photo uploads to Cloudinary, and live ticket tracking.
   - **Days 7–8 (Dec 06 – Dec 07):** Staff department queue, HOD oversight dashboard (overdue in red), and monthly CSV export.
   - **Day 9 (Dec 08):** Nodemailer transactional emails, 48-hour SLA cron alert watcher, and 5-ticket/day rate limiter.
   - **Day 10 (Dec 09 – Dec 10):** Cloud deployment to Render & Vercel, live DRIEMS campus pilot, and final project demo.
3. **Team Division & Governance:** Structured 4-person team workflow pairing experienced developers (Ankit & Pragyan) with first-year students (SK & Gourav) to guarantee code quality, mentorship, and high delivery velocity.
