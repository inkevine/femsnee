/**
 * inspection-service — process entry point (bootstrap)
 *
 * Purpose:
 *   Inspection scheduling/completion and maintenance logging for fire extinguishers.
 *
 * Gateway paths (via api-gateway path rewrite):
 *   /api/inspections → /inspections
 *   /api/maintenance → /maintenance
 *
 * Inter-service:
 *   Calls notification-service POST /internal after scheduling (HTTP, not JWT).
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.INSPECTION_SERVICE_PORT || 3004;

app.listen(PORT, () => {
  console.log(`[inspection-service] http://localhost:${PORT}`);
});
