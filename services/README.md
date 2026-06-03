# FEMS Microservices — Layered Architecture

Each service follows **routes → controllers → repositories** (plus validators and services where needed).

## Service Ports (via concurrently)

| Service | Port | Entry |
|---------|------|-------|
| API Gateway | 3000 | `services/api-gateway/src/index.js` |
| Auth | 3001 | `services/auth-service/src/index.js` |
| User | 3002 | `services/user-service/src/index.js` |
| Extinguisher | 3003 | `services/extinguisher-service/src/index.js` |
| Inspection | 3004 | `services/inspection-service/src/index.js` |
| Reporting | 3005 | `services/reporting-service/src/index.js` |
| Notification | 3006 | `services/notification-service/src/index.js` |

## Folder Structure (per service)

```
service-name/
  src/
    index.js          # Bootstrap + listen
    app.js            # Express app wiring
    routes/           # HTTP route definitions
    controllers/      # Request handling, business orchestration
    repositories/     # MySQL data access
    validators/       # express-validator rules
    services/         # External clients (e.g. notification HTTP client)
    config/           # (gateway only) service registry
    middleware/       # (gateway only) proxy setup
```

## API Gateway

- `config/services.config.js` — upstream URLs and path rewrites
- `routes/gateway.routes.js` — mounts proxies per microservice
- `middleware/proxy.middleware.js` — forwards JWT `Authorization` header

## Run All Services

From project root (requires local MySQL, no Docker):

```bash
npm run install:all
npm run db:setup    # import schema once
npm run seed
npm run dev         # starts all 7 processes with concurrently
```
