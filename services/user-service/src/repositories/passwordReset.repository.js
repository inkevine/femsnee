/**
 * user-service — password reset token persistence
 *
 * Purpose:
 *   One-hour opaque tokens emailed in forgot-password links; single-use via `used` flag.
 *
 * Who calls it:
 *   - user.controller forgotPassword / resetPassword
 *
 * Table: password_reset_tokens (user_id, token, expires_at, used)
 */

const { getPool } = require('../../../../packages/shared');

class PasswordResetRepository {
  /** Store random hex token after forgot-password request */
  async create(userId, token, expiresAt) {
    const pool = getPool();
    await pool.execute(
      'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
      [userId, token, expiresAt]
    );
  }

  /** Valid = not used and not expired */
  async findValid(token) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT user_id FROM password_reset_tokens WHERE token = ? AND used = 0 AND expires_at > NOW()',
      [token]
    );
    return rows[0] || null;
  }

  async markUsed(token) {
    const pool = getPool();
    await pool.execute('UPDATE password_reset_tokens SET used = 1 WHERE token = ?', [token]);
  }
}

module.exports = new PasswordResetRepository();
