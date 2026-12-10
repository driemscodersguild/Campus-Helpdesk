# Campus Helpdesk — Documentation Index

Welcome to the comprehensive technical documentation for **Campus Helpdesk**, engineered for **DRIEMS Campus**.

This documentation suite covers every architectural, design, database, API, security, operational, and team division aspect of the platform.

---

## Document Navigation Matrix

| # | Document | File Path | Focus & Content Highlights |
| :-: | :--- | :--- | :--- |
| **01** | **Introduction** | [01-introduction.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/01-introduction.md) | Problem statement, campus background, core objectives, stakeholder personas, and tech stack overview. |
| **02** | **High-Level Design (HLD)** | [02-high-level-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/02-high-level-design.md) | System context, end-to-end user journey sequence, ticket state machine, automated department routing matrix, and 48-hour SLA escalation. |
| **03** | **Low-Level Design (LLD)** | [03-low-level-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/03-low-level-design.md) | Modular backend architecture (Controller-Service-Repository), state transition validation, 48h cron engine logic, 5-ticket daily rate limiter, and Cloudinary upload pipeline. |
| **04** | **System Architecture** | [04-system-architecture.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/04-system-architecture.md) | Cloud deployment topology (Vercel/Render/PostgreSQL), React PWA offline architecture, network security, and free-tier quota budgeting. |
| **05** | **Database Design** | [05-database-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/05-database-design.md) | Full PostgreSQL ER Diagram (Mermaid), normalized 6-table DDL schema, foreign key cascades, performance indexes, and complete SQL seed data (5 depts, 15 categories, demo users). |
| **06** | **API Specification** | [06-api-specification.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) | REST API contracts for Auth, Tickets, Staff Queue, HOD Admin, CSV Export, and Notifications with request/response schemas and HTTP status codes. |
| **07** | **Wireframes & UI Flow** | [07-wireframes-and-ui-flow.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/07-wireframes-and-ui-flow.md) | Wireframes and layout specifications for the Animated Landing Page (Home, About, Categories, Contact, FAQs), Student Mobile PWA (Login, My Tickets, Problem Form, Detail Stepper), Staff Queue, and HOD Dashboard. |
| **08** | **Security & Performance** | [08-security-and-performance.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/08-security-and-performance.md) | RBAC route authorization matrix, JWT security, 5-ticket daily rate limit, Zod input validation, Cloudinary MIME security, secrets isolation, and DB indexing. |
| **09** | **Strict Rules & Protocol** | [09-rules-and-workflow.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/09-rules-and-workflow.md) | **Non-negotiable engineering rules & AI agent constraints:** PR limit strictly < 300 changed lines, no direct push to main, Squash and Merge only, mandatory branch deletion, and zero credentials in git. |
| **10** | **Team Tasks & Roadmap** | [10-team-tasks-and-roadmap.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md) | **10-Day Sprint Calendar (Nov 30 – Dec 10, 2026)** with hard daily deadlines, 4-member role distribution (Ankit, Pragyan, SK, Gourav), senior-junior mentorship pairings, mid-sprint rotation, and Step 1-6 member-wise TODO checklists. |
| **11** | **Testing & Learning Guide** | [11-testing-resources-guide.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/11-testing-resources-guide.md) | Curated testing tutorials, guides, and practical code snippets for **SK** (Postman, Supertest, Ethereal Email) and **Gourav** (Chrome DevTools, 60fps Framer Motion profiling, Lighthouse PWA, Usability testing). |

---

## Recommended Reading Path by Team Role

- **For Ankit (Backend Lead & Architect):**
  Read [02-high-level-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/02-high-level-design.md) -> [03-low-level-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/03-low-level-design.md) -> [05-database-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/05-database-design.md) -> [06-api-specification.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) -> [08-security-and-performance.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/08-security-and-performance.md) -> [10-team-tasks-and-roadmap.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md).
- **For Pragyan (Frontend Lead & Architect):**
  Read [02-high-level-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/02-high-level-design.md) -> [04-system-architecture.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/04-system-architecture.md) -> [06-api-specification.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) -> [07-wireframes-and-ui-flow.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/07-wireframes-and-ui-flow.md) -> [10-team-tasks-and-roadmap.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md).
- **For SK (Junior Backend & QA):**
  Read [01-introduction.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/01-introduction.md) -> [05-database-design.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/05-database-design.md) -> [06-api-specification.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) -> [11-testing-resources-guide.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/11-testing-resources-guide.md#part-1-backend-testing-master-guide-for-sk) -> [10-team-tasks-and-roadmap.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md).
- **For Gourav (Junior Frontend & UI):**
  Read [01-introduction.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/01-introduction.md) -> [06-api-specification.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/06-api-specification.md) -> [07-wireframes-and-ui-flow.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/07-wireframes-and-ui-flow.md) -> [11-testing-resources-guide.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/11-testing-resources-guide.md#part-2-frontend-testing--usability-master-guide-for-gourav) -> [10-team-tasks-and-roadmap.md](file:///c:/Users/ankit/OneDrive/Documents/GitHub/Campus-Helpdesk/docs/10-team-tasks-and-roadmap.md).
