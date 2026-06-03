/**
 * auth-service — refresh token persistence (MySQL)
 *
 * Purpose:
 *   Stores hashed refresh tokens so logout and rotation can revoke sessions.
 *   Raw tokens never stored — only SHA-256 hash matches incoming refresh JWT.
 *
 * Who calls it:
 *   - auth.controller.js on login (create), logout (revoke), refresh (findValid)
 *
 * SQL tables: refresh_tokens (user_id, token_hash, expires_at, revoked)
 */

const { getPool } = require('../../../../packages/shared');

class RefreshTokenRepository {
  /**
   * Insert a new refresh session after successful login.
   *
   * @param {number} userId
   * @param {string} tokenHash - SHA-256 of the JWT refresh token string
   * @param {Date} expiresAt - Typically 7 days from issue
   */
  async create(userId, tokenHash, expiresAt) {
    const pool = getPool();
    await pool.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, tokenHash, expiresAt]
    );
  }

  /**
   * Find a non-revoked, non-expired refresh row for token rotation.
   *
   * @returns {Promise<object|null>} Row with id or null if invalid
   */
  async findValid(userId, tokenHash) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id FROM refresh_tokens
       WHERE user_id = ? AND token_hash = ? AND revoked = 0 AND expires_at > NOW()`,
      [userId, tokenHash]
    );
    return rows[0] || null;
  }

  /**
   * Mark refresh token revoked on logout (idempotent for unknown hashes).
   */
  async revoke(userId, tokenHash) {
    const pool = getPool();
    await pool.execute(
      'UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ? AND token_hash = ?',
      [userId, tokenHash]
    );
  }
}

module.exports = new RefreshTokenRepository();
