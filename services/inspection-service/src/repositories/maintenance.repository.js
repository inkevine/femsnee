/**
 * inspection-service — maintenance_logs persistence (MySQL)
 *
 * Purpose:
 *   Insert maintenance records and list with extinguisher serial + inspector name joins.
 *
 * Side effect:
 *   setExtinguisherMaintenance updates fire_extinguishers.status when issues reported.
 */

const { getPool } = require('../../../../packages/shared');

class MaintenanceRepository {
  async create(data) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO maintenance_logs
        (extinguisher_id, inspector_id, action_taken, maintenance_date, issues_identified, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.extinguisherId,
        data.inspectorId,
        data.actionTaken,
        data.maintenanceDate,
        data.issuesIdentified ?? null,
        data.notes ?? null,
      ]
    );
    const [rows] = await pool.execute('SELECT * FROM maintenance_logs WHERE id = ?', [result.insertId]);
    return rows[0];
  }

  /**
   * @param {string|undefined} extinguisherId - Optional query filter
   */
  async findAll(extinguisherId) {
    const pool = getPool();
    let sql = `SELECT m.*, e.serial_number, u.first_name, u.last_name
               FROM maintenance_logs m
               JOIN fire_extinguishers e ON e.id = m.extinguisher_id
               JOIN users u ON u.id = m.inspector_id WHERE 1=1`;
    const params = [];
    if (extinguisherId) {
      sql += ' AND m.extinguisher_id = ?';
      params.push(extinguisherId);
    }
    sql += ' ORDER BY m.maintenance_date DESC';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  /** Flag asset as needing maintenance when issues_identified text provided */
  async setExtinguisherMaintenance(extinguisherId) {
    const pool = getPool();
    await pool.execute(
      "UPDATE fire_extinguishers SET status = 'maintenance' WHERE id = ?",
      [extinguisherId]
    );
  }
}

module.exports = new MaintenanceRepository();
