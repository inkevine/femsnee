/**
 * user-service — request validation rules (express-validator)
 *
 * Purpose:
 *   Declarative input checks shared with other services via packages/shared/validators.
 *
 * Who calls it:
 *   - user.routes.js chains rules before UserController methods
 */

const { body } = require('express-validator');
const {
  emailBody,
  personNameBody,
  personNameOptional,
  passwordBody,
  otpBody,
  phoneOptionalBody,
} = require('../../../../packages/shared/validators');

/** Step 1: send OTP — collect user details before email verification */
const registerSendOtpRules = [
  personNameBody('firstName', 'First name'),
  personNameBody('lastName', 'Last name'),
  emailBody('email'),
  passwordBody('password'),
];

/** Step 2: complete registration — requires valid OTP */
const registerRules = [...registerSendOtpRules, otpBody()];

/** Authenticated profile update — all fields optional but validated when present */
const updateProfileRules = [
  personNameOptional('firstName', 'First name'),
  personNameOptional('lastName', 'Last name'),
  phoneOptionalBody(),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordBody('newPassword'),
];

const forgotPasswordRules = [emailBody('email')];

const resetPasswordRules = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  passwordBody('newPassword'),
];

/** Admin enable/disable user — boolean flag only */
const setUserStatusRules = [
  body('isActive')
    .custom((value) => typeof value === 'boolean')
    .withMessage('isActive must be true or false'),
];

/** Admin invites inspector — email + name; system generates temporary password */
const inviteInspectorRules = [
  personNameBody('firstName', 'First name'),
  personNameBody('lastName', 'Last name'),
  emailBody('email'),
  phoneOptionalBody(),
];

module.exports = {
  registerSendOtpRules,
  registerRules,
  updateProfileRules,
  changePasswordRules,
  forgotPasswordRules,
  resetPasswordRules,
  setUserStatusRules,
  inviteInspectorRules,
};
