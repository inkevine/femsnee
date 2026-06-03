/**
 * auth-service — process entry point (bootstrap)
 *
 * Purpose:
 *   Starts the authentication microservice: login, logout, token validate, refresh.
 *
 * Role in microservices:
 *   Issues JWT access/refresh tokens; stores refresh token hashes in MySQL.
 *   All other services trust access tokens signed with the shared JWT secret.
 *
 * Who calls it:
 *   - api-gateway proxies /api/auth/* here (port 3001 default)
 *   - Other services do not call auth directly for each request; they verify JWT locally
 *
 * Related: app.js, routes/auth.routes.js, controllers/auth.controller.js
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.AUTH_SERVICE_PORT || 3001;

app.listen(PORT, () => {
  console.log(`[auth-service] http://localhost:${PORT}`);
});
