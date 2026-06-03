/**
 * notification-service — notifications table persistence (MySQL)
 *
 * Table: notifications (user_id, title, message, type, related_id, is_read)
 */

const { getPool } = require('../../../../packages/shared');

class NotificationRepository {
  async create({ userId, title, message, type, relatedId }) {
    const pool = getPool();
    const [result] = await pool.execute(
      'INSERT INTO notifications (user_id, title, message, type, related_id) VALUES (?, ?, ?, ?, ?)',
      [userId, title, message, type, relatedId ?? null]
    );
    return result.insertId;
  }

  /** Latest 50 for inbox UI */
  async findByUser(userId, unreadOnly) {
    const pool = getPool();
    let sql = 'SELECT * FROM notifications WHERE user_id = ?';
    const params = [userId];
    if (unreadOnly) sql += ' AND is_read = 0';
    sql += ' ORDER BY created_at DESC LIMIT 50';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async markRead(id, userId) {
    const pool = getPool();
    await pool.execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
      id,
      userId,
    ]);
  }
}

module.exports = new NotificationRepository();
