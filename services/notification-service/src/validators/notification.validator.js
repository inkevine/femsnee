/**
 * notification-service — validation for internal create payload
 *
 * POST /internal body shape expected from inspection-service axios client.
 */

const { body } = require('express-validator');

const internalRules = [
  body('userId').isInt({ min: 1 }),
  body('title').trim().notEmpty(),
  body('message').trim().notEmpty(),
  body('type').optional().isIn(['inspection', 'maintenance', 'compliance', 'system']),
  body('relatedId').optional().isInt(),
  body('sendEmail').optional().isBoolean(),
  body('emailMeta').optional().isObject(),
];

module.exports = { internalRules };
