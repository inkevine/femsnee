/**
 * api-gateway — Express application factory
 *
 * Purpose:
 *   Composes security middleware, local routes (health, Swagger), and the reverse
 *   proxy router that forwards /api/* to downstream microservices.
 *
 * Role in microservices:
 *   Edge layer: CORS for the SPA, Helmet headers, no database access.
 *
 * Who calls it:
 *   - index.js starts this app
 *   - Integration tests may require('./app') without listening
 *
 * Request flow:
 *   1. /health  → gateway health (aggregates upstream probes)
 *   2. /api-docs → OpenAPI UI
 *   3. gateway.routes → proxy to auth, user, extinguisher, inspection, reporting, notification
 *   4. unmatched → 404 JSON
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const healthRoutes = require('./routes/health.routes');
const docsRoutes = require('./routes/docs.routes');
const gatewayRoutes = require('./routes/gateway.routes');

const app = express();
// Used by shared error handler and logs to identify this process
app.locals.serviceName = 'api-gateway';

// Basic HTTP hardening; CSP disabled so Swagger UI assets load in dev
app.use(helmet({ contentSecurityPolicy: false }));
// Allow browser SPA (credentials + cookies if added later) from FRONTEND_URL
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Gateway health (not proxied) — ops and frontend readiness checks
app.use('/health', healthRoutes);

// Swagger UI — documents the public /api/* contract
app.use('/api-docs', docsRoutes);

// Proxy all /api/* to microservices — see gateway.routes.js
app.use(gatewayRoutes);

// Catch-all when no local or proxied route matched
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

module.exports = app;
