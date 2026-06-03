/**
 * auth-service — authentication HTTP routes
 *
 * Purpose:
 *   Maps public auth endpoints to AuthController methods with validation and
 *   optional JWT middleware from packages/shared.
 *
 * Who calls it:
 *   - Frontend via gateway: /api/auth/login, logout, validate, refresh
 *
 * RBAC:
 *   - login, validate, refresh: public (credentials or refresh token)
 *   - logout: requires authenticate middleware (valid access token)
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  validateRequest,
} = require('../../../../packages/shared');
const authController = require('../controllers/auth.controller');
const { loginRules, refreshRules, validateTokenRules } = require('../validators/auth.validator');

const router = express.Router();

/** POST /login — email/password → access + refresh JWT */
router.post('/login', loginRules, validateRequest, asyncHandler((req, res) => authController.login(req, res)));
/** POST /logout — revoke refresh token; requires Bearer access token */
router.post('/logout', authenticate, asyncHandler((req, res) => authController.logout(req, res)));
/** POST /validate — other services or gateway can check token without full login */
router.post('/validate', validateTokenRules, validateRequest, (req, res) => authController.validate(req, res));
/** POST /refresh — exchange refresh token for new access token */
router.post('/refresh', refreshRules, validateRequest, asyncHandler((req, res) => authController.refresh(req, res)));

module.exports = router;
