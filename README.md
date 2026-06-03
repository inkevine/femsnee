# TZW LTD — Fire Extinguisher Management System (FEMS)

RESTful microservices-based system for managing fire extinguisher inventory, inspections, maintenance, compliance, and real-time reporting.

## Features

- **Microservices architecture** — Auth, User, Extinguisher, Inspection, Reporting, Notification services behind an API Gateway
- **JWT authentication** with role-based access control (Admin, Inspector, User)
- **MySQL database** with normalized schema, indexes, and backup scripts
- **Swagger/OpenAPI** documentation at `http://localhost:3000/api-docs`
- **React frontend** with modern dashboard UI
- **PDF & CSV report export**

## Quick Start

### Prerequisites

- Node.js 18+
- **Local MySQL 8** (no Docker required)

### 1. Configure environment

```bash
copy .env.example .env
```

Set `DB_HOST`, `DB_USER`, `DB_PASSWORD` for your local MySQL instance.

### 2. Install dependencies

```bash
npm run install:all
npm run install:frontend
```

### 3. Create database & seed users

```bash
npm run db:setup
npm run seed
```

| Email | Password | Role |
|-------|----------|------|
| admin@tzw.ltd | Admin@123 | admin |
| inspector@tzw.ltd | Inspector@123 | inspector |
| user@tzw.ltd | User@1234 | user |

### 4. Start backend (all microservices via concurrently)

```bash
npm run dev
```

Runs API Gateway (3000) + Auth, User, Extinguisher, Inspection, Reporting, Notification (3001–3006).

### 5. Start frontend

```bash
cd frontend && npm run dev
```

Open **http://localhost:5173** — API Gateway at **http://localhost:3000** — Swagger at **http://localhost:3000/api-docs**

## Project Structure

```
restfulFe/
├── database/          # schema.sql, seed, backup scripts
├── docs/              # ERD, OpenAPI, implementation plan, guides, UI mockups
├── frontend/          # React SPA
├── packages/shared/   # Shared DB pool, JWT, RBAC utilities
├── services/          # Microservices + API Gateway
└── tests/             # API integration tests
```

## API Overview

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/login` | Login |
| `POST /api/users/register` | Register |
| `GET /api/extinguishers` | List extinguishers |
| `POST /api/inspections` | Schedule inspection |
| `POST /api/maintenance` | Log maintenance |
| `GET /api/reports/inventory` | Inventory report |
| `GET /api/reports/export/{type}?format=pdf\|csv` | Export report |

## Documentation

- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [ERD](docs/ERD.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [User Manual](docs/USER_MANUAL.md)
- [UI Mockups](docs/ui-mockups/index.html)

## Testing

```bash
npm test
```

## License

TZW LTD — Academic / Project Use
