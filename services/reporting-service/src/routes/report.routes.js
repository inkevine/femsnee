/**
 * reporting-service — report and export HTTP routes
 *
 * Gateway: /api/reports → this router at service root.
 *
 * RBAC:
 *   reports.view — JSON summary endpoints
 *   reports.export — GET /export/:reportType?format=pdf|csv
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  authorizePermission,
} = require('../../../../packages/shared');
const reportController = require('../controllers/report.controller');

const router = express.Router();

router.get(
  '/inventory',
  authenticate,
  authorizePermission('reports', 'view'),
  asyncHandler((req, res) => reportController.inventory(req, res))
);
router.get(
  '/inspections',
  authenticate,
  authorizePermission('reports', 'view'),
  asyncHandler((req, res) => reportController.inspections(req, res))
);
router.get(
  '/compliance',
  authenticate,
  authorizePermission('reports', 'view'),
  asyncHandler((req, res) => reportController.compliance(req, res))
);
router.get(
  '/maintenance',
  authenticate,
  authorizePermission('reports', 'view'),
  asyncHandler((req, res) => reportController.maintenance(req, res))
);
router.get(
  '/export/:reportType',
  authenticate,
  authorizePermission('reports', 'export'),
  asyncHandler((req, res) => reportController.export(req, res))
);

module.exports = router;
