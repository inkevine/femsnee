/**
 * @fems/shared/validators — Central input validation rules for all microservices.
 *
 * All services import these chains so validation behaviour stays consistent
 * (same email rules on login, registration, and password reset).
 */

const { body, param } = require('express-validator');

/**
 * Shared regex for lowercase-only emails — duplicated in frontend validation.js
 * as LOWERCASE_EMAIL_REGEX for client-side pre-checks.
 */
/** Only lowercase local-part and domain — rejects capitals before storage */
const LOWERCASE_EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

/**
 * Reject emails that contain uppercase characters (business rule).
 * @param {string} value — trimmed email string
 */
function assertLowercaseEmail(value) {
  if (value !== value.toLowerCase()) {
    throw new Error('Email must not contain capital letters — use lowercase only');
  }
  if (!LOWERCASE_EMAIL_PATTERN.test(value)) {
    throw new Error('Enter a valid email address (lowercase letters, numbers, and @ only)');
  }
  return true;
}

/**
 * Standard email field: required, lowercase-only, max 255 chars.
 * @param {string} [field='email'] — JSON body property name
 */
function emailBody(field = 'email') {
  return body(field)
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .custom(assertLowercaseEmail)
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters')
    .customSanitizer((value) => value.toLowerCase());
}

/**
 * Person name (first/last): letters, spaces, hyphen, apostrophe; 2–100 chars.
 */
function personNameBody(field, label) {
  return body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isLength({ min: 2, max: 100 })
    .withMessage(`${label} must be between 2 and 100 characters`)
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage(`${label} may only contain letters, spaces, hyphens, and apostrophes`);
}

/** Optional person name for profile updates */
function personNameOptional(field, label) {
  return body(field)
    .optional()
    .trim()
    .notEmpty()
    .withMessage(`${label} cannot be empty when provided`)
    .isLength({ min: 2, max: 100 })
    .matches(/^[a-zA-Z\s'-]+$/);
}

/**
 * Password strength: 8–20 chars, at least one upper, lower, and digit.
 */
function passwordBody(field = 'password') {
  return body(field)
    .isLength({ min: 8, max: 20 })
    .withMessage('Password must be between 8 and 20 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must include uppercase, lowercase, and a number');
}

/**
 * Six-digit numeric OTP for email verification (registration flow).
 * Used on POST /users/register after send-otp.
 */
function otpBody() {
  return body('otp')
    .trim()
    .notEmpty()
    .withMessage('Verification code is required')
    .isLength({ min: 6, max: 6 })
    .withMessage('Verification code must be exactly 6 digits')
    .isNumeric()
    .withMessage('Verification code must contain only numbers');
}

/**
 * Optional phone — digits, spaces, +, -, parentheses.
 * Used on profile update and inspector invite routes.
 */
function phoneOptionalBody() {
  return body('phone')
    .optional({ nullable: true })
    .trim()
    .matches(/^[\d\s+\-()]{7,20}$/)
    .withMessage('Phone must be 7–20 characters (digits, spaces, +, -, parentheses only)');
}

/**
 * Positive integer route param (resource id).
 * Standard for :id paths on extinguishers, inspections, users, notifications.
 */
function idParamRule(paramName = 'id') {
  return param(paramName).isInt({ min: 1 }).withMessage('Invalid resource id');
}

/** Non-empty trimmed string with max length */
function requiredString(field, label, maxLen = 255) {
  return body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isLength({ max: maxLen })
    .withMessage(`${label} must not exceed ${maxLen} characters`);
}

/** Public validator factories — attach to routes as [...chains, validateRequest] */
module.exports = {
  emailBody,
  personNameBody,
  personNameOptional,
  passwordBody,
  otpBody,
  phoneOptionalBody,
  idParamRule,
  requiredString,
  assertLowercaseEmail,
  LOWERCASE_EMAIL_PATTERN,
};
