/**
 * api-gateway — local health route wiring
 *
 * Purpose:
 *   Exposes GET /health on the gateway itself (not proxied). Used by Docker,
 *   Kubernetes, and the frontend to detect degraded backends before login.
 *
 * Who calls it:
 *   - Monitoring: GET http://gateway:3000/health
 *   - health.controller aggregates probes to each microservice /health
 */

const express = require('express');
const healthController = require('../controllers/health.controller');

const router = express.Router();

/**
 * GET / — gateway liveness + upstream dependency matrix
 */
router.get('/', (req, res, next) => {
  healthController.get(req, res).catch(next);
});

module.exports = router;
