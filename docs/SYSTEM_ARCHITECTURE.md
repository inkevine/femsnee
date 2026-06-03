# TZW LTD — Fire Extinguisher Management System (FEMS)
## Detailed System Architecture

### 1. Purpose and scope

FEMS is a web-based platform for **TZW LTD** to manage fire extinguisher inventory, schedule and record inspections, log maintenance, generate compliance reports, and administer users. The system targets three roles—**admin**, **inspector**, and **standard user**—each with different permissions enforced in both the API and the React frontend.

---

### 2. Architectural style

The backend follows a **microservices** pattern:

- Each business capability runs as an independent **Node.js / Express** process.
- A single **API Gateway** is the only public HTTP entry point for the SPA.
- All services share one **MySQL 8** database (`fems_db`) for simplicity; boundaries are logical, not physical per database.
- Cross-cutting code (JWT, DB pool, validation helpers, RBAC) lives in **`packages/shared`**.

This gives clear separation of concerns while keeping deployment straightforward for academic or SME use.

---

### 3. Logical architecture diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLIENT TIER                                      │
│  React 18 SPA (Vite) — Browser                                         │
│  • AuthContext (JWT in localStorage)                                     │
│  • Role-based routes & UI (permissions.js)                             │
│  • API client → /api/* (proxied in dev to gateway :3000)                │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTPS / HTTP
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (:3000)                                 │
│  • CORS, Helmet headers                                                  │
│  • Reverse proxy to microservices                                        │
│  • Swagger UI at /api-docs                                               │
│  • Health at /health                                                     │
└───┬─────────┬─────────┬─────────┬─────────┬─────────┬─────────────────┘
    │         │         │         │         │         │
    ▼         ▼         ▼         ▼         ▼         ▼
┌───────┐ ┌───────┐ ┌───────────┐ ┌───────────┐ ┌─────────┐ ┌──────────────┐
│ Auth  │ │ User  │ │Extinguisher│ │Inspection │ │Reporting│ │ Notification │
│ :3001 │ │ :3002 │ │  :3003    │ │  :3004    │ │  :3005  │ │    :3006     │
└───┬───┘ └───┬───┘ └─────┬─────┘ └─────┬─────┘ └────┬────┘ └──────┬───────┘
    │         │           │             │            │             │
    └─────────┴───────────┴─────────────┴────────────┴─────────────┘
                                    │
                                    ▼
                    ┌───────────────────────────┐
                    │   MySQL 8 — fems_db        │
                    │   (single schema, shared)  │
                    └───────────────────────────┘

External (optional):
  Gmail SMTP — registration OTP & password reset emails
```

---

### 4. Microservices responsibilities

| Service | Port | Base path (via gateway) | Responsibility |
|---------|------|-------------------------|----------------|
| **API Gateway** | 3000 | `/api/*`, `/api-docs` | Routing, CORS, rate limiting hooks, Swagger |
| **Auth** | 3001 | `/api/auth` | Login, logout, JWT access/refresh, token validate |
| **User** | 3002 | `/api/users` | Registration + OTP, profile, password reset, admin user list/status, **inspector invite** |
| **Extinguisher** | 3003 | `/api/extinguishers` | CRUD for fire extinguishers, search/filter/pagination |
| **Inspection** | 3004 | `/api/inspections`, `/api/maintenance` | Schedule/complete inspections, maintenance logs |
| **Reporting** | 3005 | `/api/reports` | Inventory, inspection, compliance, maintenance reports; PDF/CSV export |
| **Notification** | 3006 | `/api/notifications` | In-app notifications for users |

---

### 5. Request flow (example: login)

1. User submits email/password on `Login.jsx`.
2. Frontend validates **lowercase email** and calls `POST /api/auth/login`.
3. Vite dev server proxies `/api` → gateway `:3000`.
4. Gateway forwards to **auth-service** `POST /login`.
5. `express-validator` runs `loginRules` (shared `emailBody` + password).
6. Controller loads user by email, checks `is_active`, verifies bcrypt hash.
7. Issues **access JWT** (1h) and **refresh JWT** (7d); refresh hash stored in `refresh_tokens`.
8. JSON `{ success, data: { accessToken, refreshToken, user } }` returns to client.
9. `AuthContext` stores tokens and user in `localStorage`; protected routes render.

---

### 6. Security architecture

| Layer | Mechanism |
|-------|-----------|
| Transport | HTTPS recommended in production; CORS restricted to `FRONTEND_URL` |
| Authentication | JWT Bearer tokens on protected routes |
| Authorization | Role claims in JWT + `authorizePermission(resource, action)` middleware |
| Passwords | bcrypt cost factor 12 |
| Registration | Email OTP (6 digits, 10 min TTL, hashed in DB) before account creation |
| Input | Centralized validation in `packages/shared/validators.js` |
| Headers | Helmet on gateway (CSP disabled for Swagger) |

**RBAC matrix (summary):**

- **admin** — users, reports, extinguisher CRUD, all inspections/maintenance.
- **inspector** — view extinguishers only; complete inspections; log maintenance.
- **user** — view extinguishers; schedule inspections; own profile.

---

### 7. Data architecture

- One database **`fems_db`** with normalized tables (see `docs/ERD_DESCRIPTION.md`).
- Foreign keys enforce referential integrity; cascades on user-owned child rows where appropriate.
- Indexes on `email`, `serial_number`, `status`, `expiry_date`, `inspection_date` for reporting.

**Registration OTP flow** uses `registration_otps` (email, hashed OTP, JSON payload with pre-hashed password) — user row is created only after OTP verification.

---

### 8. Frontend architecture

| Area | Technology / pattern |
|------|----------------------|
| Build | Vite 5 |
| UI | React 18, React Router 6 |
| State | Context API (`AuthContext`) |
| Styling | Global CSS variables (fire-safety theme) |
| Charts | CSS-only bar/pie components (`MiniCharts.jsx`) |
| API | `fetch` wrapper in `api.js` with unified error formatting |

Pages map to domain areas: Dashboard, Extinguishers, Inspections, Maintenance, Reports, Users (admin), Profile, auth screens.

---

### 9. Validation architecture

All HTTP bodies are validated **before** controllers run:

1. Route attaches validator array + `validateRequest` from `@fems/shared`.
2. Rules live in per-service `validators/*.js` but **email/password/name** rules import `packages/shared/validators.js`.
3. Failures return **400** with human-readable `message` and optional `errors[]` array.

**Key business rules:**

- **Email** — must be valid format and **all lowercase** (no capital letters).
- **Password** — 8–20 chars, upper + lower + digit.
- **Inspector invite** — admin `POST /api/users/users/inspectors/invite`; system emails temporary password; inspector changes it on Profile.
- **Names** — 2–100 chars, letters/spaces/hyphen/apostrophe only.
- **OTP** — exactly 6 numeric digits.
- **Extinguisher** — enum type/size/status; expiry after installation.
- **Inspection time** — 24-hour `HH:MM` format.

See `docs/VALIDATION_RULES.md` for the full table.

---

### 10. Email subsystem

User-service sends mail via **nodemailer** + Gmail SMTP (`SMTP_*` in `.env`):

- Registration OTP
- Password reset link (`FRONTEND_URL/reset-password?token=...`)

In development, OTP may be echoed in API response when SMTP is not configured.

---

### 11. Deployment view

Typical local stack:

```bash
npm run db:setup && npm run seed
npm run dev          # gateway + all services (concurrently)
cd frontend && npm run dev   # :5173
```

Production: run each service under a process manager (PM2/systemd), gateway behind reverse proxy (nginx), MySQL managed instance, secrets in environment variables.

---

### 12. API contract convention

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "message": "Human readable", "errors": [ ... ] }
```

OpenAPI specification: `docs/openapi/openapi.yaml` (served at `/api-docs`).

---

### 13. Extensibility

- New roles: extend `packages/shared/permissions.js` and frontend `utils/permissions.js`.
- New reports: add query in reporting-service repository + route.
- New microservice: register in `services/api-gateway/src/config/services.config.js` and proxy route.

---

### 14. Related documentation

| Document | Content |
|----------|---------|
| `docs/ERD.md` | Mermaid diagram + relationship summary |
| `docs/ERD_DESCRIPTION.md` | Narrative entity/attribute descriptions |
| `docs/VALIDATION_RULES.md` | Field-level validation reference |
| `docs/IMPLEMENTATION_PLAN.md` | Phased delivery checklist |
| `docs/DEPLOYMENT_GUIDE.md` | Operations setup |
