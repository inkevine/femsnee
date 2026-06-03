/**
 * extinguisher-service — inventory HTTP routes
 *
 * Gateway path: /api/extinguishers → this router at service root.
 *
 * RBAC permissions (packages/shared):
 *   list | create | view | update | delete on resource 'extinguishers'
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  authorizePermission,
  validateRequest,
} = require('../../../../packages/shared');
const extinguisherController = require('../controllers/extinguisher.controller');
const { createRules, updateRules, idParamRules } = require('../validators/extinguisher.validator');

const router = express.Router();

/** GET / — paginated list with query filters (search, status, type, location) */
router.get(
  '/',
  authenticate,
  authorizePermission('extinguishers', 'list'),
  asyncHandler((req, res) => extinguisherController.list(req, res))
);

/** POST / — create asset; serial must be unique */
router.post(
  '/',
  authenticate,
  authorizePermission('extinguishers', 'create'),
  createRules,
  validateRequest,
  asyncHandler((req, res) => extinguisherController.create(req, res))
);

/** GET /:id/detail — asset + recent inspections and maintenance */
router.get(
  '/:id/detail',
  authenticate,
  authorizePermission('extinguishers', 'view'),
  idParamRules,
  validateRequest,
  asyncHandler((req, res) => extinguisherController.getDetail(req, res))
);

/** GET /:id — single asset summary */
router.get(
  '/:id',
  authenticate,
  authorizePermission('extinguishers', 'view'),
  idParamRules,
  validateRequest,
  asyncHandler((req, res) => extinguisherController.getById(req, res))
);

router.put(
  '/:id',
  authenticate,
  authorizePermission('extinguishers', 'update'),
  updateRules,
  validateRequest,
  asyncHandler((req, res) => extinguisherController.update(req, res))
);

router.delete(
  '/:id',
  authenticate,
  authorizePermission('extinguishers', 'delete'),
  idParamRules,
  validateRequest,
  asyncHandler((req, res) => extinguisherController.remove(req, res))
);

module.exports = router;
