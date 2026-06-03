# TZW LTD — Fire Extinguisher Management System
## Implementation Plan

### 1. Architecture Overview

The system uses a **RESTful microservices** pattern with an API Gateway as the single entry point for clients.

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────────────────┐
│ React SPA   │────▶│ API Gateway :3000│────▶│ Microservices (3001–3006)   │
└─────────────┘     └──────────────────┘     └──────────────┬──────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │ MySQL 8 (fems_db)│
                                                    └─────────────────┘
```

| Service | Port | Responsibility |
|---------|------|----------------|
| API Gateway | 3000 | Routing, CORS, rate limiting, Swagger UI |
| Auth Service | 3001 | Login, logout, JWT, token validation |
| User Service | 3002 | Registration, profiles, password recovery |
| Extinguisher Service | 3003 | CRUD for fire extinguishers |
| Inspection Service | 3004 | Inspection scheduling, maintenance logs |
| Reporting Service | 3005 | Inventory, compliance, maintenance reports; PDF/CSV export |
| Notification Service | 3006 | Email/in-app notifications for inspections |

### 2. Technology Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 18+ |
| Framework | Express.js |
| Database | MySQL 8 |
| Auth | JWT + bcrypt password hashing |
| API Docs | OpenAPI 3.0 (Swagger UI at `/api-docs`) |
| Frontend | React 18 + Vite + React Router |
| Export | PDFKit (PDF), fast-csv (CSV) |

### 3. User Roles (RBAC)

| Role | Permissions |
|------|-------------|
| **admin** | Full access: users, settings, all extinguishers, reports |
| **inspector** | Inspections, maintenance logs, view extinguishers |
| **user** | View status, schedule inspections, view own history |

### 4. Implementation Phases

#### Phase 1 — Foundation (Activity 1)
- [x] ERD and `database/schema.sql`
- [x] OpenAPI specification in `docs/openapi/openapi.yaml`
- [x] UI mockup references in `docs/ui-mockups/`

#### Phase 2 — User & Auth (Activity 2)
- [x] User registration with validation, OTP verification, and duplicate prevention
- [x] JWT login/logout with role claims
- [x] Profile CRUD, change password, forgot-password flow (API + frontend)

#### Phase 3 — Extinguisher & Inspection (Activity 3)
- Extinguisher CRUD with enums (type, size, status)
- Inspection scheduling with notifications
- Maintenance logging by inspectors

#### Phase 4 — Reporting (Activity 4)
- Real-time inventory, inspection, compliance, maintenance reports
- PDF and CSV export endpoints

#### Phase 5 — Delivery (Activity 5)
- Postman/Newman tests, database backup scripts
- Deployment guide and user manual

### 5. Database Strategy

Single MySQL database `fems_db` with normalized tables:
- `users`, `password_reset_tokens`
- `fire_extinguishers`
- `inspections`, `maintenance_logs`
- `notifications`

Indexes on foreign keys, `email`, `serial_number`, `status`, and `expiry_date` for report performance.

### 6. Security Measures

- Passwords hashed with bcrypt (cost factor 12)
- JWT access tokens (1h) and refresh tokens (7d)
- Role-based middleware on protected routes
- Input validation via express-validator
- Helmet and CORS on gateway

### 7. Running Locally

```bash
# Local MySQL (no Docker)
npm run db:setup
npm run seed

# Install and run all services with concurrently
npm run install:all
npm run dev

# Frontend
cd frontend && npm run dev
```

### 7b. Architecture & data documentation

- [`docs/SYSTEM_ARCHITECTURE.md`](./SYSTEM_ARCHITECTURE.md) — detailed system design
- [`docs/ERD_DESCRIPTION.md`](./ERD_DESCRIPTION.md) — entity and relationship narrative
- [`docs/VALIDATION_RULES.md`](./VALIDATION_RULES.md) — input validation (incl. lowercase email)

### 8. Repository Deliverables Checklist

- [x] Source code
- [x] Swagger documentation (`/api-docs`)
- [x] Database schema + backup script
- [x] ERD (`docs/ERD.md`)
- [x] UI mockups (`docs/ui-mockups/`)
- [x] Test suite (`tests/`)
- [x] Deployment guide (`docs/DEPLOYMENT_GUIDE.md`)
- [x] User manual (`docs/USER_MANUAL.md`)
