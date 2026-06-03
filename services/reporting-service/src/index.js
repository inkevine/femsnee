/**
 * reporting-service — process entry point (bootstrap)
 *
 * Purpose:
 *   Analytics summaries and CSV/PDF exports across inventory, inspections,
 *   compliance (expiry), and maintenance data.
 *
 * Who calls it:
 *   - api-gateway /api/reports/*
 *   - Admin/reporting UI (requires reports.view / reports.export permissions)
 */

const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
const PORT = process.env.REPORTING_SERVICE_PORT || 3005;

app.listen(PORT, () => {
  console.log(`[reporting-service] http://localhost:${PORT}`);
});
