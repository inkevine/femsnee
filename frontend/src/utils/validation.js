/**
 * @file validation.js
 * @description Client-side form validation — mirrors packages/shared/validators.js.
 *
 * Provides immediate feedback before API calls and keeps error messages aligned with
 * express-validator chains on the server. Returns null when valid, or an error string.
 */

/** Backend password policy — must match passwordBody() in shared validators */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,20}$/;

/** Lowercase-only email (no capital letters) — matches LOWERCASE_EMAIL_PATTERN */
export const LOWERCASE_EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export const PASSWORD_HINT =
  '8–20 characters with uppercase, lowercase, and a number (e.g. Inspect@12)';

export const EMAIL_HINT = 'Use lowercase letters only (e.g. user@company.com)';

/**
 * Validate email for login, register, forgot-password, invite forms.
 * @param {string} email
 * @returns {string|null} Error message or null
 */
export function validateEmail(email) {
  if (!email?.trim()) return 'Email is required';
  const trimmed = email.trim();
  if (trimmed !== trimmed.toLowerCase()) {
    return 'Email must not contain capital letters — use lowercase only';
  }
  if (!LOWERCASE_EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address';
  }
  return null;
}

/**
 * Password strength check for register / reset / profile forms.
 * @param {string} password
 * @returns {string|null}
 */
export function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (password.length > 20) {
    return 'Password must not exceed 20 characters';
  }
  if (!PASSWORD_REGEX.test(password)) {
    return PASSWORD_HINT;
  }
  return null;
}

/**
 * Person name (first/last) — letters, spaces, hyphen, apostrophe.
 * @param {string} value
 * @param {string} label — Field label for error messages
 * @returns {string|null}
 */
export function validateName(value, label) {
  if (!value?.trim()) return `${label} is required`;
  if (value.trim().length < 2) return `${label} must be at least 2 characters`;
  if (!/^[a-zA-Z\s'-]+$/.test(value.trim())) {
    return `${label} may only contain letters, spaces, hyphens, and apostrophes`;
  }
  return null;
}

/**
 * Full self-registration form (details step before OTP).
 * @param {object} form — firstName, lastName, email, password, confirmPassword
 * @returns {string|null}
 */
export function validateRegistrationForm(form) {
  const first = validateName(form.firstName, 'First name');
  if (first) return first;
  const last = validateName(form.lastName, 'Last name');
  if (last) return last;
  const emailErr = validateEmail(form.email);
  if (emailErr) return emailErr;
  const pwdError = validatePassword(form.password);
  if (pwdError) return pwdError;
  if (form.password !== form.confirmPassword) return 'Passwords do not match';
  return null;
}

/** Admin invite inspector form — no password (system generates and emails it) */
export function validateInviteInspectorForm(form) {
  const first = validateName(form.firstName, 'First name');
  if (first) return first;
  const last = validateName(form.lastName, 'Last name');
  if (last) return last;
  return validateEmail(form.email);
}
