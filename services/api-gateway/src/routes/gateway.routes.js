/**
 * api-gateway — reverse proxy route mounts
 *
 * Purpose:
 *   Wires each public /api/* prefix to the correct upstream microservice using
 *   http-proxy-middleware (see proxy.middleware.js).
 *
 * Role in microservices:
 *   This is the routing table clients effectively see; internal services listen on
 *   private ports (3001–3006) not exposed to the browser in production.
 *
 * Who calls it:
 *   - app.js mounts this router at application root (after /health and /api-docs)
 *   - Frontend: fetch('/api/auth/login'), '/api/users/me', etc.
 *
 * RBAC note:
 *   The gateway does not enforce roles; JWT is forwarded in Authorization and
 *   each downstream service validates permissions.
 */

const express = require('express');
const servicesConfig = require('../config/services.config');
const { createServiceProxy } = require('../middleware/proxy.middleware');

const router = express.Router();

// POST /api/auth/login → auth-service POST /login
router.use(
  servicesConfig.auth.gatewayPath,
  createServiceProxy(servicesConfig.auth.url, {
    serviceBasePath: servicesConfig.auth.serviceBasePath,
    serviceName: 'auth-service',
  })
);

// User administration and self-service account APIs
router.use(
  servicesConfig.user.gatewayPath,
  createServiceProxy(servicesConfig.user.url, {
    serviceBasePath: servicesConfig.user.serviceBasePath,
    serviceName: 'user-service',
  })
);

// Extinguisher registry used by inspections and reporting
router.use(
  servicesConfig.extinguisher.gatewayPath,
  createServiceProxy(servicesConfig.extinguisher.url, {
    serviceBasePath: servicesConfig.extinguisher.serviceBasePath,
    serviceName: 'extinguisher-service',
  })
);

// Inspection service: two gateway mounts → two upstream path prefixes
servicesConfig.inspection.routes.forEach(({ gatewayPath, serviceBasePath }) => {
  router.use(
    gatewayPath,
    createServiceProxy(servicesConfig.inspection.url, {
      serviceBasePath,
      serviceName: 'inspection-service',
    })
  );
});

// Report generation and export downloads
router.use(
  servicesConfig.reporting.gatewayPath,
  createServiceProxy(servicesConfig.reporting.url, {
    serviceBasePath: servicesConfig.reporting.serviceBasePath,
    serviceName: 'reporting-service',
  })
);

// Notification inbox and email triggers
router.use(
  servicesConfig.notification.gatewayPath,
  createServiceProxy(servicesConfig.notification.url, {
    serviceBasePath: servicesConfig.notification.serviceBasePath,
    serviceName: 'notification-service',
  })
);

module.exports = router;
