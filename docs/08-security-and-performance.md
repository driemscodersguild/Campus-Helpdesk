# Campus Helpdesk — Security & Performance Engineering Guide

## 1. Security Architecture & Threat Mitigation

Campus Helpdesk handles student reports, infrastructure vulnerability reports (electrical/safety issues), and internal campus communication. Security is enforced through defense-in-depth across transport, authentication, authorization, and data storage.

```mermaid
flowchart TD
    subgraph ClientPerimeter["Client Boundary"]
        InputSanitizer["XSS Sanitization & Zod Schemas"]
        SecureStorage["HttpOnly Cookies / Memory JWT"]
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
        AuditLogging["Immutable Status Audit Logs"]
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
| `GET /tickets/:id` | If Owner | If Same Dept | Yes | `verifyTicketAccess` |
| `POST /tickets/:id/reopen` | If Owner | No | Yes | `verifyTicketAccess` |
| `PATCH /tickets/:id/status` | No | If Same Dept | Yes | `requireRole(['staff', 'hod'])` |
| `GET /staff/tickets` | No | Yes | Yes | `requireRole(['staff', 'hod'])` |
| `GET /admin/tickets` | No | No | Yes | `requireRole(['hod'])` |
| `GET /admin/reports/monthly` | No | No | Yes | `requireRole(['hod'])` |

---

## 3. Rate Limiting & Abuse Prevention

### 3.1. Daily Student Ticket Quota
- **Rule:** Maximum **5 tickets per student per calendar day**.
- **Implementation:** Checked before file upload or database insertion via indexed SQL query:
  ```sql
  SELECT COUNT(*) FROM tickets 
  WHERE student_id = $1 AND created_at >= CURRENT_DATE;
  ```
- Exceeding limit returns `429 Too Many Requests`.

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
const createTicketSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(2000),
  room: z.string().trim().min(2).max(80),
  categoryId: z.coerce.number().int().positive()
});
```

---

## 5. File Upload Security (Cloudinary)

1. **Memory Storage:** Uploads are streamed through Node.js RAM buffers via Multer; no files are saved to the server's local disk.
2. **MIME Verification:** Only `image/jpeg`, `image/png`, and `image/webp` are permitted. Executables (`.exe`, `.sh`), scripts (`.js`, `.php`), and HTML are rejected immediately.
3. **File Size Limit:** Capped at **5 MB**.
4. **Cloudinary Transformation:** Images are sanitized, stripped of EXIF metadata (protecting student GPS privacy), compressed, and delivered over HTTPS via Cloudinary CDN.

---

## 6. Secrets Management & Environment Isolation

- **Absolute Rule:** Passwords, JWT secrets, database connection strings, and Cloudinary keys are **never** committed to version control.
- Project uses `dotenv` locally with `.env` added to `.gitignore`.
- An audited `.env.example` file is maintained in the repository root.

```bash
# .env.example template
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/campus_helpdesk
JWT_SECRET=super_secret_jwt_random_key_min_32_chars
CLOUDINARY_CLOUD_NAME=driems-helpdesk
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=your_api_secret_here
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=campushelpdesk.driems@gmail.com
SMTP_PASS=google_app_password_here
FRONTEND_URL=http://localhost:5173
```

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
1. **Code Splitting:** Dynamic `React.lazy()` imports for Staff and HOD dashboard bundles. Students on mobile only download the lightweight student shell (~120KB gzipped).
2. **Cloudinary Dynamic Resizing:** Ticket thumbnails request `w_400,h_300,c_fill,q_auto,f_auto` to save student mobile cellular data.
3. **PWA Service Worker:** Cache-first strategy for UI icons, stylesheets, and fonts ensures the user interface renders instantly even with high latency campus Wi-Fi.
