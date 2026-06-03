/**
 * user-service — process entry point (bootstrap)
 *
 * Purpose:
 *   Starts the user/profile microservice: registration with OTP, profile, passwords,
 *   admin user list, inspector invites, account enable/disable.
 *
 * Role in microservices:
 *   Owns writes to `users` and related tables (registration_otps, password_reset_tokens).
 *   auth-service reads users for login only.
 *
 * Who calls it:
 *   - api-gateway /api/users/*
 *   - Frontend registration, profile, admin user management pages
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.USER_SERVICE_PORT || 3002;

app.listen(PORT, () => {
  console.log(`[user-service] http://localhost:${PORT}`);
});
