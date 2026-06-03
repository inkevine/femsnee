/**
 * notification-service — HTTP routes
 *
 * Public (gateway):
 *   GET / — list for authenticated user
 *   PUT /:id/read — mark one read
 *
 * Internal (NOT via gateway in prod):
 *   POST /internal — inspection-service creates notifications + optional email
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  validateRequest,
} = require('../../../../packages/shared');
const notificationController = require('../controllers/notification.controller');
const { internalRules } = require('../validators/notification.validator');

const router = express.Router();

/** Inter-service endpoint (no JWT — internal network only) */
router.post(
  '/internal',
  internalRules,
  validateRequest,
  asyncHandler((req, res) => notificationController.createInternal(req, res))
);

router.get('/', authenticate, asyncHandler((req, res) => notificationController.list(req, res)));
router.put('/:id/read', authenticate, asyncHandler((req, res) => notificationController.markRead(req, res)));

module.exports = router;
