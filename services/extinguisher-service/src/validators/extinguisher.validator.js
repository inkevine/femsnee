/**
 * extinguisher-service — request validation (express-validator)
 *
 * Purpose:
 *   Inventory CRUD with enum checks from constants.js and date ordering rules.
 *
 * Who calls it:
 *   - extinguisher.routes.js before controller methods
 */

const { body } = require('express-validator');
const { idParamRule, requiredString } = require('../../../../packages/shared/validators');
const { TYPES, SIZES, STATUSES } = require('../constants');

/** Create extinguisher — serial and location required; dates must be ISO8601 */
const createRules = [
  requiredString('serialNumber', 'Serial number', 50),
  requiredString('location', 'Location', 255),
  body('type')
    .notEmpty()
    .withMessage('Type is required')
    .isIn(TYPES)
    .withMessage(`Type must be one of: ${TYPES.join(', ')}`),
  body('size')
    .notEmpty()
    .withMessage('Size is required')
    .isIn(SIZES)
    .withMessage(`Size must be one of: ${SIZES.join(', ')}`),
  body('installationDate')
    .isISO8601({ strict: true })
    .withMessage('Installation date must be a valid date (YYYY-MM-DD)')
    .toDate(),
  body('expiryDate')
    .isISO8601({ strict: true })
    .withMessage('Expiry date must be a valid date (YYYY-MM-DD)')
    .toDate()
    .custom((expiry, { req }) => {
      // Business rule: expiry must be strictly after installation
      if (req.body.installationDate && expiry <= req.body.installationDate) {
        throw new Error('Expiry date must be after installation date');
      }
      return true;
    }),
  body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('notes').optional().trim().isLength({ max: 2000 }).withMessage('Notes must not exceed 2000 characters'),
];

/** Partial update — id in URL; only provided fields are validated */
const updateRules = [
  idParamRule('id'),
  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Location cannot be empty')
    .isLength({ max: 255 }),
  body('type').optional().isIn(TYPES),
  body('size').optional().isIn(SIZES),
  body('installationDate').optional().isISO8601({ strict: true }),
  body('expiryDate').optional().isISO8601({ strict: true }),
  body('status').optional().isIn(STATUSES),
  body('notes').optional().trim().isLength({ max: 2000 }),
];

const idParamRules = [idParamRule('id')];

module.exports = { createRules, updateRules, idParamRules };
