/**
 * extinguisher-service — liveness probe
 */

const express = require('express');
const { success } = require('../../../../packages/shared');
const router = express.Router();

router.get('/', (req, res) => success(res, { service: 'extinguisher-service', status: 'ok' }));

module.exports = router;
