/**
 * inspection-service — maintenance log HTTP routes
 *
 * Gateway: /api/maintenance → /maintenance
 *
 * RBAC: maintenance.list | create
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  authorizePermission,
  validateRequest,
} = require('../../../../packages/shared');
const maintenanceController = require('../controllers/maintenance.controller');
const { maintenanceRules } = require('../validators/inspection.validator');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorizePermission('maintenance', 'list'),
  asyncHandler((req, res) => maintenanceController.list(req, res))
);

router.post(
  '/',
  authenticate,
  authorizePermission('maintenance', 'create'),
  maintenanceRules,
  validateRequest,
  asyncHandler((req, res) => maintenanceController.create(req, res))
);

module.exports = router;
