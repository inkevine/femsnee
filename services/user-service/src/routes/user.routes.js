/**
 * user-service — user and account HTTP routes
 *
 * Purpose:
 *   Maps REST endpoints to UserController with authenticate / authorizePermission.
 *
 * Who calls it:
 *   - Frontend via api-gateway /api/users/*
 *
 * RBAC summary:
 *   - Public: register/send-otp, register, forgot-password, reset-password
 *   - Authenticated: profile, change-password
 *   - users.list: GET /users
 *   - users.manage: PATCH status, POST inspectors/invite
 */

const express = require('express');
const {
  asyncHandler,
  authenticate,
  authorizePermission,
  validateRequest,
} = require('../../../../packages/shared');
const userController = require('../controllers/user.controller');
const {
  registerSendOtpRules,
  registerRules,
  updateProfileRules,
  changePasswordRules,
  forgotPasswordRules,
  resetPasswordRules,
  setUserStatusRules,
  inviteInspectorRules,
} = require('../validators/user.validator');

const router = express.Router();

/** Step 1 of self-registration — sends 6-digit OTP email */
router.post(
  '/register/send-otp',
  registerSendOtpRules,
  validateRequest,
  asyncHandler((req, res) => userController.sendRegistrationOtp(req, res))
);
/** Step 2 — verify OTP and insert user with role "user" */
router.post('/register', registerRules, validateRequest, asyncHandler((req, res) => userController.register(req, res)));
/** Current user profile from JWT id */
router.get('/profile', authenticate, asyncHandler((req, res) => userController.getProfile(req, res)));
router.put('/profile', authenticate, updateProfileRules, validateRequest, asyncHandler((req, res) => userController.updateProfile(req, res)));
router.put('/change-password', authenticate, changePasswordRules, validateRequest, asyncHandler((req, res) => userController.changePassword(req, res)));
/** Password reset flow — always returns generic message (no email enumeration) */
router.post('/forgot-password', forgotPasswordRules, validateRequest, asyncHandler((req, res) => userController.forgotPassword(req, res)));
router.post('/reset-password', resetPasswordRules, validateRequest, asyncHandler((req, res) => userController.resetPassword(req, res)));
/** Admin: list all users with accountStatus derived field */
router.get(
  '/users',
  authenticate,
  authorizePermission('users', 'list'),
  asyncHandler((req, res) => userController.listUsers(req, res))
);
/** Admin: enable/disable account — blocks login in auth-service when disabled */
router.patch(
  '/users/:id/status',
  authenticate,
  authorizePermission('users', 'manage'),
  setUserStatusRules,
  validateRequest,
  asyncHandler((req, res) => userController.setUserStatus(req, res))
);
/** Admin: create inspector + email temporary password */
router.post(
  '/users/inspectors/invite',
  authenticate,
  authorizePermission('users', 'manage'),
  inviteInspectorRules,
  validateRequest,
  asyncHandler((req, res) => userController.inviteInspector(req, res))
);

module.exports = router;
