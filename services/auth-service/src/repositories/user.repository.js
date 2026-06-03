/**
 * auth-service — user data access for authentication (MySQL)
 *
 * Purpose:
 *   Read-only and minimal-write access to the shared `users` table for login
 *   and refresh flows. Full profile CRUD lives in user-service.
 *
 * Who calls it:
 *   - auth.controller.js only
 *
 * RBAC:
 *   This repository does not filter by role; controller enforces is_active.
 *
 * SQL:
 *   - findByEmail: needs password_hash for bcrypt
 *   - findActiveById: refresh must not work for deactivated accounts
 */

const { getPool } = require('../../../../packages/shared');

class UserRepository {
  /**
   * Find user by email including password hash for login.
   *
   * @param {string} email - Already normalized lowercase from validator
   * @returns {Promise<object|null>} Full row or null
   */
  async findByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, email, password_hash, role, first_name, last_name, is_active, has_logged_in
       FROM users WHERE email = ?`,
      [email]
    );
    return rows[0] || null;
  }

  /**
   * Find active user by id (for token refresh).
   *
   * @param {number} id - From refresh JWT payload
   */
  async findActiveById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT id, email, role FROM users WHERE id = ? AND is_active = 1',
      [id]
    );
    return rows[0] || null;
  }

  /**
   * First successful login — invited inspectors become "Active" in admin UI.
   *
   * @param {number} id - User primary key
   */
  async markLoggedIn(id) {
    const pool = getPool();
    await pool.execute('UPDATE users SET has_logged_in = 1 WHERE id = ?', [id]);
  }
}

module.exports = new UserRepository();
