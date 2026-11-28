# Campus Helpdesk — System Architecture

## 1. Physical Deployment & Hosting Architecture

The system is deployed on cost-effective, cloud-native hosting environments suited for collegiate deployments, leveraging free-tier provisions without compromising uptime or responsiveness.

```mermaid
graph TD
    subgraph Internet["Public Internet"]
        UserBrowser["DRIEMS Student & Staff Browsers\n(Mobile PWA / Desktop)"]
    end

    subgraph FrontendCloud["Frontend Infrastructure (Vercel / Netlify)"]
        EdgeCDN["Global Anycast CDN"]
        PWARoot["React + Vite Single Page Application\n- Manifest.json\n- Service Worker (Offline Cache)\n- Responsive UI Assets"]
        EdgeCDN --> PWARoot
    end

    subgraph BackendCloud["Backend Cloud Environment (Render / Railway)"]
        Ingress["HTTPS Reverse Proxy / Load Balancer"]
        NodeCluster["Node.js + Express Container\n- REST API Services\n- SLA Watcher Cron Engine\n- Database Connection Pool (pg.Pool)"]
        Ingress --> NodeCluster
    end

    subgraph DatabaseCloud["Cloud Relational Database (Render / Neon / Supabase)"]
        Postgres[(Managed PostgreSQL 15+\n- ACID Compliant\n- Read/Write Connection Pool)]
    end

    subgraph ThirdPartyCloud["External Cloud Integrations"]
        CloudinaryService["Cloudinary Media Cloud\n(Encrypted CDN Storage)"]
        GoogleSMTP["Google Gmail SMTP Server\n(Port 587 / TLS)"]
    end

    UserBrowser -->|HTTPS / Static Assets| EdgeCDN
    UserBrowser -->|HTTPS / REST API + JWT| Ingress
    NodeCluster -->|SSL / TCP Port 5432| Postgres
    NodeCluster -->|HTTPS API Stream| CloudinaryService
    NodeCluster -->|TLS SMTP / Port 587| GoogleSMTP
```

---

## 2. Progressive Web Application (PWA) Client Architecture

The frontend is compiled using **Vite + React 18** and packaged as a Progressive Web Application to provide a native mobile app feel on students' Android and iOS devices, paired with a public animated landing page.

```mermaid
flowchart TD
    subgraph PWA_Shell["PWA Application Shell"]
        Manifest["manifest.webmanifest\n(Icons, Colors, Display: Standalone)"]
        ServiceWorker["Service Worker (Workbox / Vite PWA)\n- Cache-First for static JS/CSS/Fonts\n- Network-First for API requests\n- Offline Fallback Page"]
        ReactRouter["React Router v6\n- Public Landing Page (/, #home, #about, #contact)\n- Public Auth Route (/login)\n- Protected Student Routes (/report, /my-tickets)\n- Staff Routes (/staff/queue)\n- HOD Routes (/admin/dashboard)"]
        StateStore["Client State (Zustand / React Context)\n- Auth Session & User Profile\n- Active Tickets Cache\n- Notification Badges"]
        AnimationEngine["Animation Layer\n- Framer Motion + Tailwind CSS\n- Micro-interactions, tickers & 60fps transitions"]
    end

    Manifest --> ServiceWorker
    ServiceWorker --> ReactRouter
    ReactRouter --> AnimationEngine
    ReactRouter --> StateStore
```

### Key PWA & Frontend Capabilities:
1. **Animated Landing Experience:** Features an interactive, scroll-animated landing page (`/`) with Hero, About, Category Showcase, and Contact sections using Framer Motion and Tailwind CSS.
2. **Code Splitting & Bundle Performance:** The marketing landing page and dashboards are split via `React.lazy()` so student mobile devices load only the essential app shell without extra overhead.
3. **Add to Home Screen:** Prompts students on first visit to install the Helpdesk icon on their home screen without requiring an App Store download.
4. **Instant Shell Load:** The service worker caches static assets locally, allowing the login screen and ticket submission form to render in under 1 second even on spotty 3G campus Wi-Fi.
5. **Offline Resilience:** If network connectivity drops while browsing ticket history, cached tickets remain readable with an unobtrusive "Offline Mode" status banner.

---

## 3. Communication Protocols & Security Perimeters

| Path | Protocol | Security Controls | Purpose |
| :--- | :--- | :--- | :--- |
| **Client to Frontend** | HTTPS / TLS 1.3 | Strict-Transport-Security, Content-Security-Policy | Delivery of PWA application bundle. |
| **Client to Backend API** | HTTPS / TLS 1.3 | Bearer JWT Header, CORS whitelisting, Rate Limiter | API authentication, ticket creation, status updates. |
| **Backend to PostgreSQL** | SSL (verify-full) | Encrypted DB connection string, VPC or IP restriction | Secure queries, schema migrations, and transactions. |
| **Backend to Cloudinary** | HTTPS / REST | Cloudinary API Key & Secret signing | Authenticated photo upload and transformation streams. |
| **Backend to SMTP** | TLS / TCP (587) | App Password authentication (Never raw account password) | Secure transactional email notifications. |

---

## 4. Resource Budgets & Free-Tier Quota Management

To maintain continuous, uninterrupted operation on free-tier cloud platforms, the architecture enforces strict resource controls:

| Service | Free Tier Allocation | System Quota Strategy |
| :--- | :--- | :--- |
| **Cloudinary** | 25 Monthly Credits (~25,000 transformations / ~25GB) | Auto-compress uploaded photos to WebP format, max resolution 1200x1200px, 80% quality. |
| **Gmail SMTP** | 500 emails/day | Batch notification alerts; send emails only on critical lifecycle triggers (Created, Resolved, Escalated). |
| **PostgreSQL** | 500MB - 1GB (Neon / Supabase / Render) | Compact schema, proper data types (`VARCHAR`, `TIMESTAMPTZ`, `INT`), indexed foreign keys. |
| **Render / Railway** | 512MB RAM, shared vCPU | Node process memory capped to 400MB; connection pool limited to max 10 concurrent connections. |

---

## 5. Logging, Telemetry & Error Handling Strategy

1. **HTTP Access Logging:** `morgan('combined')` outputs incoming request methods, paths, status codes, and latency in milliseconds.
2. **Structured Error Logging:** Centralized error-handling middleware intercepts runtime exceptions, formats a clean JSON error response for the client, and outputs stack traces to the console for debugging.
3. **Graceful Shutdown:** The Express server traps `SIGTERM` and `SIGINT` signals, closes active HTTP sockets, terminates the database pool safely, and stops background cron jobs to prevent connection leaks during restarts.
