/**
 * extinguisher-service — domain enumerations
 *
 * Purpose:
 *   Allowed values for type, size, and status fields — shared by validators and UI.
 *
 * Who calls it:
 *   - extinguisher.validator.js (express-validator isIn checks)
 */

module.exports = {
  TYPES: ['Water', 'CO2', 'Foam', 'Dry Chemical'],
  SIZES: ['1.5 lb', '5 lb', '9 lb', '12 lb'],
  STATUSES: ['active', 'inactive', 'expired', 'maintenance'],
};
