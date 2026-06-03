/**
 * extinguisher-service — process entry point (bootstrap)
 *
 * Purpose:
 *   Fire extinguisher asset registry: CRUD, search, paginated list, detail with history.
 *
 * Who calls it:
 *   - api-gateway /api/extinguishers/*
 *   - inspection-service reads extinguishers by id (local repository copy)
 *   - reporting-service aggregates inventory SQL
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.EXTINGUISHER_SERVICE_PORT || 3003;

app.listen(PORT, () => {
  console.log(`[extinguisher-service] http://localhost:${PORT}`);
});
