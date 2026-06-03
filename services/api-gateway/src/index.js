/**
 * api-gateway — process entry point (bootstrap)
 *
 * Purpose:
 *   Loads shared environment variables, creates the Express app, and binds the
 *   HTTP listener. This is the single public port most clients use (default 3000).
 *
 * Role in microservices:
 *   The gateway does not implement business logic; it routes /api/* to internal
 *   services and exposes /health and /api-docs locally.
 *
 * Who calls it:
 *   - React frontend (via Vite dev proxy or direct URL)
 *   - Operators / load balancers hitting /health
 *   - Developers opening Swagger at /api-docs
 *
 * Related files: ./app.js (middleware + route mounting)
 */

// Shared monorepo env loader (DATABASE_URL, JWT secrets, service URLs, etc.)
const { loadEnv } = require('../../../packages/shared');
loadEnv();

const app = require('./app');
// GATEWAY_PORT is the only port the SPA typically needs to know about
const PORT = process.env.GATEWAY_PORT || 3000;

// Start listening — all proxied traffic flows through this process
app.listen(PORT, () => {
  console.log(`[api-gateway]      http://localhost:${PORT}`);
  console.log(`[api-gateway] docs http://localhost:${PORT}/api-docs`);
});
