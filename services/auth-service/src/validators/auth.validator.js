/**
 * auth-service — request validation rules (express-validator)
 *
 * Purpose:
 *   Declarative input checks before AuthController runs. Failures become 400 JSON
 *   via validateRequest middleware in packages/shared.
 *
 * Who calls it:
 *   - auth.routes.js chains loginRules | refreshRules | validateTokenRules
 *
 * Conventions:
 *   - emailBody() from shared enforces lowercase normalized email (matches DB)
 */

const { body } = require('express-validator');
const { emailBody } = require('../../../../packages/shared/validators');

/** Login credentials — email must be lowercase; password required */
const loginRules = [
  emailBody('email'),
  body('password').notEmpty().withMessage('Password is required'),
];

/** Refresh body must include the opaque refresh JWT string */
const refreshRules = [
  body('refreshToken').trim().notEmpty().withMessage('Refresh token is required'),
];

/** Token validation endpoint — access JWT in body */
const validateTokenRules = [
  body('token').trim().notEmpty().withMessage('Access token is required'),
];

module.exports = { loginRules, refreshRules, validateTokenRules };
