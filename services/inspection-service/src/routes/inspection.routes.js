/**
 * inspection-service — inspection HTTP routes
 *
 * Gateway: /api/inspections → mounted here at /inspections
 *
 * RBAC:
 *   inspections.list | schedule | complete
 *
 * Role note:
 *   Controller filters list by scheduledBy when req.user.role === 'user'
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  authorizePermission,
  validateRequest,
} = require('../../../../packages/shared');
const inspectionController = require('../controllers/inspection.controller');
const { scheduleRules, completeRules } = require('../validators/inspection.validator');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorizePermission('inspections', 'list'),
  asyncHandler((req, res) => inspectionController.list(req, res))
);

router.post(
  '/',
  authenticate,
  authorizePermission('inspections', 'schedule'),
  scheduleRules,
  validateRequest,
  asyncHandler((req, res) => inspectionController.schedule(req, res))
);

/** PUT /:id/complete — inspector records pass/fail result */
router.put(
  '/:id/complete',
  authenticate,
  authorizePermission('inspections', 'complete'),
  completeRules,
  validateRequest,
  asyncHandler((req, res) => inspectionController.complete(req, res))
);

module.exports = router;
