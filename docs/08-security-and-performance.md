# Campus Helpdesk — Security & Performance Engineering Guide

## 1. Security Architecture & Threat Mitigation

Campus Helpdesk handles student reports, infrastructure vulnerability reports (electrical/safety issues), and internal campus communication. Security is enforced through defense-in-depth across transport, authentication, authorization, and data storage.

```mermaid
flowchart TD
    subgraph ClientPerimeter["Client Boundary"]
        InputSanitizer["XSS Sanitization & Zod Schemas"]
        SecureStorage["Bearer JWT in localStorage\n(Zustand persist — HttpOnly cookies planned)"]
    end

    subgraph NetworkPerimeter["Network & Gateway Boundary"]
        CORSGuard["Strict CORS Origin Whitelist"]
        RateLimiter["IP & Student Ticket Rate Limiter"]
        HelmetHeaders["Helmet Security Headers\n(HSTS, CSP, X-Frame-Options)"]
    end

    subgraph ApplicationPerimeter["Application Boundary"]
        AuthGuard["JWT Signature & Expiry Verification"]
        RBAC["Role-Based Access Control Guards\n(student vs. staff vs. hod)"]
        FileInspector["MIME & Magic Bytes File Validator"]
    end

    subgraph DataPerimeter["Database Boundary"]
        PreparedStmts["Parameterized SQL Queries (Zero SQL Injection)"]
        AuditLogging["Immutable Status Audit Logs\n(Planned — no audit table yet)"]
    end

    InputSanitizer --> CORSGuard --> RateLimiter --> HelmetHeaders --> AuthGuard --> RBAC --> FileInspector --> PreparedStmts --> AuditLogging
```

---

## 2. Authentication & Role-Based Access Control (RBAC)

### 2.1. JWT Token Security
- Tokens are signed using **HMAC SHA-256 (`HS256`)** with a minimum 256-bit cryptographically random secret (`JWT_SECRET`).
- Token Expiry: **7 days** for mobile PWA session persistence, with mandatory re-authentication if credentials change.
- Payload includes only non-sensitive identifiers (matches `src/utils/token.util.js` — `sub` is the user ID per the JWT standard):
  ```json
  {
    "sub": 5,
    "role": "student",
    "iat": 1795863600,
    "exp": 1796468400
  }
  ```
  `departmentId` is intentionally **not** in the token: services that need the caller's department (staff queue scoping, reopen checks) fetch the profile from the DB, so role/department changes take effect immediately.

### 2.2. Role-Based Route Authorization Matrix
Every protected endpoint strictly enforces role constraints via the `requireRole` middleware:

| API Route | Student | Staff | HOD | Guard Middleware |
| :--- | :---: | :---: | :---: | :--- |
| `POST /tickets` | Yes | No | No | `requireRole(['student'])` |
| `GET /tickets` (Self) | Yes | No | No | `requireRole(['student'])` |
| `GET /tickets/:id` | If Owner | If Same Dept | Yes | `getAccessibleTicket` (service-level check) |
| `POST /tickets/:id/comments` | If Owner | If Same Dept | Yes | `getAccessibleTicket` (service-level check) |
| `POST /tickets/:id/reopen` | If Owner | No | No | `requireRole(['student'])` + owner check |
| `PATCH /tickets/:id/status` | No | If Same Dept | Yes | `requireRole(['staff', 'hod'])` |
| `GET /staff/tickets` | No | Yes | Yes | `requireRole(['staff', 'hod'])` |
| `GET /admin/tickets` | No | No | Yes | `requireRole(['hod'])` |
| `GET /admin/reports/monthly` | No | No | Yes | `requireRole(['hod'])` |
| `GET /admin/reports/monthly/csv` | No | No | Yes | `requireRole(['hod'])` |
| `GET /categories` | Yes | Yes | Yes | Public (no auth required) |
| `GET /notifications` | Yes | Yes | Yes | `authenticate` only |

> Note: ticket access for detail/comments is enforced in the **service layer** (`getAccessibleTicket()` in `services/ticket.service.js`), not by a route middleware. Reopen is student-only — staff and HOD receive `403`.

---

## 3. Rate Limiting & Abuse Prevention

### 3.1. Daily Student Ticket Quota
- **Rule:** Maximum **5 tickets per student per calendar day** (current calendar day since local midnight).
- **Implementation:** A **service-level check** inside `services/ticket.service.js` (not a middleware), run after Zod validation and before file upload or database insertion, via indexed SQL query with a JS midnight timestamp parameter:
  ```sql
  SELECT COUNT(*) FROM tickets 
  WHERE student_id = $1 AND created_at >= $2;  -- $2 = start of today (app timezone)
  ```
- Exceeding limit returns `429 Too Many Requests` with code `DAILY_LIMIT_REACHED` and message `Daily ticket limit reached (5 tickets/day)`. The limit is configurable via `DAILY_TICKET_LIMIT` (default `5`).

### 3.2. Login Brute-Force Protection
- Using `express-rate-limit`:
  - Route: `/api/v1/auth/login`
  - Window: 15 minutes
  - Max Attempts: 10 per IP address.

---

## 4. Input Validation & Data Sanitization

- All incoming request bodies are validated against strict **Zod schemas** before reaching controllers.
- HTML tags and script injections are stripped from `title`, `description`, and `comment` fields to neutralize Cross-Site Scripting (XSS).

```javascript
const ticketCreateSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(2000),
  room: z.string().trim().min(2).max(50),
  categoryId: z.coerce.number().int().positive()
});
```

---

## 5. File Upload Security (Cloudinary)

1. **Memory Storage:** Uploads are streamed through Node.js RAM buffers via Multer; no files are saved to the server's local disk. Non-multipart (plain JSON) requests pass through untouched.
2. **MIME Verification:** Only `image/jpeg`, `image/png`, and `image/webp` are permitted. Executables (`.exe`, `.sh`), scripts (`.js`, `.php`), and HTML are rejected immediately (`415 Unsupported Media Type`).
3. **Magic-Byte Content Sniff:** After the MIME check, the first bytes of the buffer are inspected for real JPEG/PNG/WebP signatures — a `.exe` renamed to `.png` is rejected (`415`).
4. **File Size Limit:** Capped at **5 MB** (`413 Payload Too Large`).
5. **Delivery:** Photos are stored in the Cloudinary `campus-helpdesk/tickets` folder and served over HTTPS via the Cloudinary CDN. *Planned (not yet applied):* EXIF metadata stripping (student GPS privacy) and compression/transformation on upload.

---

## 6. Secrets Management & Environment Isolation

- **Absolute Rule:** Passwords, JWT secrets, database connection strings, and Cloudinary keys are **never** committed to version control.
- Project uses `dotenv` locally with `.env` added to `.gitignore` (both root and per-package ignores).
- Audited `.env.example` templates are maintained in **`server/.env.example`** and **`client/.env.example`** (there is no root-level `.env.example`).

```bash
# server/.env.example template (actual tracked file)
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_SECRET=replace_with_strong_secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

> Cloudinary and SMTP values are intentionally left **blank** in the committed template; each developer fills their own credentials locally.

---

## 7. Performance Engineering & Optimization

### 7.1. PostgreSQL Indexing Strategy
To maintain sub-20ms query response times under high concurrency:
- **`tickets (student_id, created_at)`**: Speeds up student history and daily rate-limit checks.
- **`tickets (department_id, status)`**: Enables instant loading of staff queue tabs.
- **Partial Index for SLA Breaches:**
  ```sql
  CREATE INDEX idx_tickets_sla_breach ON tickets (created_at, is_escalated) 
  WHERE status IN ('OPEN', 'ASSIGNED');
  ```
  Allows the 48-hour cron job to scan thousands of records in under 5 milliseconds.

### 7.2. Database Connection Pooling
- Using `pg.Pool` with connection pooling configured for free-tier database limits:
  ```javascript
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,               // Max concurrent connections
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000  // 10s per docs/10 §5.1 step 1 (cold free-tier pools)
  });
  ```

### 7.3. Frontend PWA Optimization
1. **Code Splitting:** *Planned — not yet implemented.* Dynamic `React.lazy()` imports for Staff and HOD dashboard bundles (the client currently has no dashboard pages; see docs/12).
2. **Cloudinary Dynamic Resizing:** *Planned — not yet applied.* Ticket thumbnails should request `w_400,h_300,c_fill,q_auto,f_auto` to save student mobile cellular data; uploads currently run without transformations.
3. **PWA Service Worker:** `vite-plugin-pwa` is configured with Network-First caching for API requests (`vite.config.js`). Cache-first icon/asset caching is pending — PWA icon assets are not yet in the repo.
