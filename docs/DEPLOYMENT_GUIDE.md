# Deployment Guide — TZW LTD FEMS

## Production Deployment Checklist

### 1. Environment Variables

Set these in production (never commit real secrets):

| Variable | Description |
|----------|-------------|
| `DB_HOST` | MySQL host |
| `DB_USER` / `DB_PASSWORD` | Database credentials |
| `JWT_SECRET` | Strong random string (32+ chars) |
| `JWT_REFRESH_SECRET` | Separate refresh secret |
| `FRONTEND_URL` | Production frontend URL for CORS |

### 2. Database Setup

```bash
mysql -u root -p < database/schema.sql
node database/seed.js
```

### 3. Run Services with PM2 (recommended)

```bash
npm run install:all

pm2 start services/auth-service/src/index.js --name fems-auth
pm2 start services/user-service/src/index.js --name fems-user
pm2 start services/extinguisher-service/src/index.js --name fems-ext
pm2 start services/inspection-service/src/index.js --name fems-ins
pm2 start services/reporting-service/src/index.js --name fems-rep
pm2 start services/notification-service/src/index.js --name fems-notif
pm2 start services/api-gateway/src/index.js --name fems-gateway
```

### 4. Frontend Build

```bash
cd frontend
npm run build
```

Serve `frontend/dist` with Nginx or any static host. Proxy `/api` to the API Gateway.

### 5. Nginx Reverse Proxy Example

```nginx
server {
    listen 80;
    server_name fems.tzw.ltd;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        root /var/www/fems/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

### 6. Database Backup (scheduled)

**Linux:**
```bash
chmod +x database/backup.sh
crontab -e
# Add: 0 2 * * * /path/to/restfulFe/database/backup.sh
```

**Windows:**
```powershell
.\database\backup.ps1
```

### 7. SSL / HTTPS

Use Let's Encrypt with Certbot on Nginx for HTTPS in production.

### 8. Health Checks

- Gateway: `GET http://localhost:3000/health`
- Each service: `GET http://localhost:300X/health`

### 9. Local Development (concurrently, no Docker)

```bash
npm run install:all
npm run db:setup
npm run seed
npm run dev
```

All microservices and the API Gateway start via `concurrently` on ports 3000–3006.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| ECONNREFUSED MySQL | Ensure Docker MySQL is running; check `DB_HOST` |
| 401 on all routes | Token expired; re-login |
| Swagger 404 | Verify `docs/openapi/openapi.yaml` exists |
| CORS errors | Set `FRONTEND_URL` in `.env` |
