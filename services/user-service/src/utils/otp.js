/**
 * user-service — registration OTP generation and verification
 *
 * Purpose:
 *   Cryptographically random 6-digit codes, bcrypt-hashed at rest, 10-minute expiry.
 *
 * Who calls it:
 *   - user.controller sendRegistrationOtp / register
 *   - registrationOtp.repository isLocked uses MAX_VERIFY_ATTEMPTS
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const MAX_VERIFY_ATTEMPTS = 5;

/** Uniform random numeric code, zero-padded to OTP_LENGTH */
function generateOtpCode() {
  const max = 10 ** OTP_LENGTH;
  const num = crypto.randomInt(0, max);
  return String(num).padStart(OTP_LENGTH, '0');
}

async function hashOtp(code) {
  return bcrypt.hash(code, 10);
}

async function compareOtp(code, hash) {
  return bcrypt.compare(code, hash);
}

function otpExpiresAt() {
  return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
}

module.exports = {
  OTP_LENGTH,
  OTP_EXPIRY_MINUTES,
  MAX_VERIFY_ATTEMPTS,
  generateOtpCode,
  hashOtp,
  compareOtp,
  otpExpiresAt,
};
