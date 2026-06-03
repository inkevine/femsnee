/**
 * user-service — liveness probe route
 *
 * Who calls it: api-gateway upstream health aggregation, Docker healthcheck
 */

const express = require('express');
const { success } = require('../../../../packages/shared');
const router = express.Router();

/** GET /health — simple ok payload */
router.get('/', (req, res) => success(res, { service: 'user-service', status: 'ok' }));

module.exports = router;
