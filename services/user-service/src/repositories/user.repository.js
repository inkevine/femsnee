/**
 * user-service — user persistence (MySQL `users` table)
 *
 * Purpose:
 *   CRUD and queries for accounts created via registration or admin invite.
 *
 * Who calls it:
 *   - user.controller.js
 *
 * RBAC:
 *   Not enforced here; controller + routes gate admin operations.
 */

const { getPool } = require('../../../../packages/shared');

class UserRepository {
  /** Duplicate check before registration or inspector invite */
  async findByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  }

  /**
   * Insert new user; has_logged_in=0 until first auth-service login.
   *
   * @returns {Promise<number>} insertId
   */
  async create({ firstName, lastName, email, passwordHash, role, phone = null }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO users (first_name, last_name, email, password_hash, role, phone, has_logged_in)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [firstName, lastName, email, passwordHash, role, phone]
    );
    return result.insertId;
  }

  /** Remove user if invite email failed after account creation */
  async deleteById(id) {
    const pool = getPool();
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
  }

  /** Profile and password change — includes password_hash for bcrypt compare */
  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, first_name, last_name, email, role, phone, password_hash, created_at, updated_at
       FROM users WHERE id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  /** Partial update — null COALESCE preserves existing column values */
  async updateProfile(id, { firstName, lastName, phone }) {
    const pool = getPool();
    await pool.execute(
      `UPDATE users SET
        first_name = COALESCE(?, first_name),
        last_name = COALESCE(?, last_name),
        phone = COALESCE(?, phone)
       WHERE id = ?`,
      [firstName || null, lastName || null, phone ?? null, id]
    );
  }

  async updatePassword(id, passwordHash) {
    const pool = getPool();
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
  }

  /** Admin user list — newest first */
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT id, first_name, last_name, email, role, is_active, has_logged_in, created_at FROM users ORDER BY created_at DESC'
    );
    return rows;
  }

  /**
   * Admin enable/disable — is_active=0 prevents auth-service login.
   *
   * @param {boolean} isActive
   */
  async setActiveStatus(id, isActive) {
    const pool = getPool();
    await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
  }
}

module.exports = new UserRepository();
