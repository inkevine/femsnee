/**
 * inspection-service — request validation (express-validator)
 *
 * Covers scheduling, completion (pass/fail), and maintenance log bodies.
 */

const { body } = require('express-validator');
const { idParamRule, requiredString } = require('../../../../packages/shared/validators');

/** Schedule a new inspection — date in future optional; time HH:MM or HH:MM:SS */
const scheduleRules = [
  body('extinguisherId')
    .isInt({ min: 1 })
    .withMessage('A valid extinguisher id is required'),
  body('inspectionDate')
    .isISO8601({ strict: true })
    .withMessage('Inspection date must be YYYY-MM-DD')
    .toDate(),
  body('inspectionTime')
    .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .withMessage('Inspection time must be 24-hour format (HH:MM)'),
  body('assignedInspectorId')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('Inspector id must be a positive integer'),
];

/** Inspector completes inspection with pass/fail result */
const completeRules = [
  idParamRule('id'),
  body('result')
    .isIn(['pass', 'fail'])
    .withMessage('Result must be pass or fail'),
  body('findings')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Findings must not exceed 2000 characters'),
];

/** Maintenance log entry tied to an extinguisher */
const maintenanceRules = [
  body('extinguisherId').isInt({ min: 1 }).withMessage('Extinguisher id is required'),
  requiredString('actionTaken', 'Action taken', 500),
  body('maintenanceDate')
    .isISO8601({ strict: true })
    .withMessage('Maintenance date must be YYYY-MM-DD')
    .toDate(),
  body('issuesIdentified')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Issues must not exceed 2000 characters'),
  body('notes').optional().trim().isLength({ max: 2000 }),
];

module.exports = { scheduleRules, completeRules, maintenanceRules };
