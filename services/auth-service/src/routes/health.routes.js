/**
 * auth-service — liveness probe route
 *
 * Purpose:
 *   Simple GET /health for Docker/Kubernetes and api-gateway upstream probes.
 *
 * Who calls it:
 *   - GET http://auth-service:3001/health (direct or via gateway aggregation)
 */

const express = require('express');
const { success } = require('../../../../packages/shared');

const router = express.Router();

/** GET / — returns { service: 'auth-service', status: 'ok' } */
router.get('/', (req, res) => success(res, { service: 'auth-service', status: 'ok' }));

module.exports = router;
