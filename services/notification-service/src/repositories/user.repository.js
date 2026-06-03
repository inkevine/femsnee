/**
 * notification-service — minimal user lookup for email delivery
 *
 * Purpose:
 *   Resolve recipient email and first_name when sending inspection scheduled mail.
 *   Does not duplicate user-service CRUD.
 */

const { getPool } = require('../../../../packages/shared');

class UserRepository {
  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, email, first_name, last_name, role
       FROM users WHERE id = ? AND is_active = 1`,
      [id]
    );
    return rows[0] || null;
  }
}

module.exports = new UserRepository();
