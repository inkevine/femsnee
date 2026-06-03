/**
 * reporting-service — liveness probe
 */

const express = require('express');
const { success } = require('../../../../packages/shared');
const router = express.Router();

router.get('/', (req, res) => success(res, { service: 'reporting-service', status: 'ok' }));

module.exports = router;
