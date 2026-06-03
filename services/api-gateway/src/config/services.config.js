/**
 * api-gateway — microservice registry (upstream URLs and path mapping)
 *
 * Purpose:
 *   Central map from public gateway paths (/api/...) to internal service base URLs.
 *   Environment variables override defaults for Docker / staging / production.
 *
 * Role in microservices:
 *   Single source of truth for proxy targets; gateway.routes.js reads this module.
 *
 * Who calls it:
 *   - gateway.routes.js (mounts proxies)
 *   - health.controller.js (probe URLs for aggregated health)
 *
 * Path rewriting notes:
 *   - Most services mount at gatewayPath with empty serviceBasePath (strip /api/auth → /login on auth-service).
 *   - inspection-service exposes two upstream prefixes: /inspections and /maintenance.
 */

module.exports = {
  // JWT login, refresh, validate — critical for all authenticated traffic
  auth: {
    url: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    gatewayPath: '/api/auth',
    serviceBasePath: '',
  },
  // User profiles, registration OTP, inspector invites, password reset
  user: {
    url: process.env.USER_SERVICE_URL || 'http://localhost:3002',
    gatewayPath: '/api/users',
    serviceBasePath: '',
  },
  // Fire extinguisher asset CRUD and inventory
  extinguisher: {
    url: process.env.EXTINGUISHER_SERVICE_URL || 'http://localhost:3003',
    gatewayPath: '/api/extinguishers',
    serviceBasePath: '',
  },
  // Inspections and maintenance work orders share one process, two route trees
  inspection: {
    url: process.env.INSPECTION_SERVICE_URL || 'http://localhost:3004',
    routes: [
      { gatewayPath: '/api/inspections', serviceBasePath: '/inspections' },
      { gatewayPath: '/api/maintenance', serviceBasePath: '/maintenance' },
    ],
  },
  // PDF/Excel exports and analytics aggregates
  reporting: {
    url: process.env.REPORTING_SERVICE_URL || 'http://localhost:3005',
    gatewayPath: '/api/reports',
    serviceBasePath: '',
  },
  // In-app notifications and email dispatch for inspection events
  notification: {
    url: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006',
    gatewayPath: '/api/notifications',
    serviceBasePath: '',
  },
};
