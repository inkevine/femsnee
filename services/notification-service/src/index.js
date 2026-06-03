/**
 * notification-service — process entry point (bootstrap)
 *
 * Purpose:
 *   In-app notification inbox and email dispatch (especially inspection scheduled).
 *
 * Who calls it:
 *   - api-gateway /api/notifications (authenticated user routes)
 *   - inspection-service POST /internal (service-to-service, no JWT)
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;

app.listen(PORT, () => {
  console.log(`[notification-service] http://localhost:${PORT}`);
});
