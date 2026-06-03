/**
 * user-service — registration OTP staging table
 *
 * Purpose:
 *   Holds bcrypt-hashed OTP + JSON payload (names, password hash) between
 *   send-otp and register steps. Prevents creating users before email verified.
 *
 * Who calls it:
 *   - user.controller sendRegistrationOtp / register
 *
 * Security:
 *   - MAX_VERIFY_ATTEMPTS locks row after brute force
 *   - deleteByEmail on resend replaces prior pending registration
 */

const { getPool } = require('../../../../packages/shared');
const { MAX_VERIFY_ATTEMPTS } = require('../utils/otp');

class RegistrationOtpRepository {
  async deleteByEmail(email) {
    const pool = getPool();
    await pool.execute('DELETE FROM registration_otps WHERE email = ?', [email]);
  }

  /** Upsert pattern: delete existing row for email then insert fresh OTP */
  async create({ email, otpHash, payload, expiresAt }) {
    const pool = getPool();
    await this.deleteByEmail(email);
    await pool.execute(
      `INSERT INTO registration_otps (email, otp_hash, payload, expires_at, attempts)
       VALUES (?, ?, ?, ?, 0)`,
      [email, otpHash, JSON.stringify(payload), expiresAt]
    );
  }

  async findByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, email, otp_hash, payload, expires_at, attempts
       FROM registration_otps WHERE email = ?`,
      [email]
    );
    return rows[0] || null;
  }

  async incrementAttempts(id) {
    const pool = getPool();
    await pool.execute('UPDATE registration_otps SET attempts = attempts + 1 WHERE id = ?', [id]);
  }

  async deleteById(id) {
    const pool = getPool();
    await pool.execute('DELETE FROM registration_otps WHERE id = ?', [id]);
  }

  /** Too many wrong OTP guesses — user must request new code */
  isLocked(record) {
    return record.attempts >= MAX_VERIFY_ATTEMPTS;
  }

  isExpired(record) {
    return new Date(record.expires_at) < new Date();
  }

  /** MySQL may return JSON column as string depending on driver config */
  parsePayload(record) {
    return typeof record.payload === 'string' ? JSON.parse(record.payload) : record.payload;
  }
}

module.exports = new RegistrationOtpRepository();
