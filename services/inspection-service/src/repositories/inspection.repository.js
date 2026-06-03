/**
 * inspection-service — inspections table persistence (MySQL)
 *
 * Purpose:
 *   CRUD for scheduled/completed inspections joined with extinguisher serial/location.
 *   Also queries users table for notification recipient lists.
 *
 * Status lifecycle:
 *   pending → completed (via complete) or overdue (reporting-service may batch-update)
 */

const { getPool } = require('../../../../packages/shared');

class InspectionRepository {
  mapRow(row) {
    return {
      id: row.id,
      extinguisherId: row.extinguisher_id,
      serialNumber: row.serial_number,
      location: row.location,
      scheduledBy: row.scheduled_by,
      assignedInspectorId: row.assigned_inspector_id,
      inspectionDate: row.inspection_date,
      inspectionTime: row.inspection_time,
      status: row.status,
      result: row.result,
      findings: row.findings,
      completedAt: row.completed_at,
      createdAt: row.created_at,
    };
  }

  /**
   * Dynamic WHERE for list filters (scheduledBy scoping, status, search on serial/location).
   */
  buildWhere(filters) {
    let sql = 'WHERE 1=1';
    const params = [];

    if (filters.scheduledBy) {
      sql += ' AND i.scheduled_by = ?';
      params.push(filters.scheduledBy);
    }
    if (filters.status) {
      sql += ' AND i.status = ?';
      params.push(filters.status);
    }
    if (filters.search) {
      sql += ' AND (e.serial_number LIKE ? OR e.location LIKE ?)';
      const term = `%${filters.search}%`;
      params.push(term, term);
    }

    return { sql, params };
  }

  async create(data) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO inspections
        (extinguisher_id, scheduled_by, assigned_inspector_id, inspection_date, inspection_time)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.extinguisherId,
        data.scheduledBy,
        data.assignedInspectorId,
        data.inspectionDate,
        data.inspectionTime,
      ]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT i.*, e.serial_number, e.location FROM inspections i
       JOIN fire_extinguishers e ON e.id = i.extinguisher_id WHERE i.id = ?`,
      [id]
    );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  async findPaginated(filters) {
    const pool = getPool();
    const page = Math.max(1, parseInt(filters.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 10));
    const offset = (page - 1) * limit;

    const { sql: whereSql, params } = this.buildWhere(filters);
    const baseFrom = `FROM inspections i JOIN fire_extinguishers e ON e.id = i.extinguisher_id`;

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total ${baseFrom} ${whereSql}`,
      params
    );
    const total = countRows[0].total;

    // Use direct template literals for LIMIT and OFFSET to avoid binary protocol bind parameter double/float type issues
    const [rows] = await pool.execute(
      `SELECT i.*, e.serial_number, e.location ${baseFrom} ${whereSql}
       ORDER BY i.inspection_date DESC, i.inspection_time DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return {
      items: rows.map((r) => this.mapRow(r)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  /**
   * Complete only pending or overdue rows — idempotent guard via affectedRows.
   */
  async complete(id, { result, findings }) {
    const pool = getPool();
    const [res] = await pool.execute(
      `UPDATE inspections SET status = 'completed', result = ?, findings = ?, completed_at = NOW()
       WHERE id = ? AND status IN ('pending', 'overdue')`,
      [result, findings, id]
    );
    return res.affectedRows > 0;
  }

  /** Broadcast targets when no specific inspector assigned on schedule */
  async findActiveInspectors() {
    const pool = getPool();
    const [rows] = await pool.execute(
      "SELECT id, email, first_name, last_name FROM users WHERE role = 'inspector' AND is_active = 1"
    );
    return rows;
  }

  async findActiveAdmins() {
    const pool = getPool();
    const [rows] = await pool.execute(
      "SELECT id, email, first_name, last_name FROM users WHERE role = 'admin' AND is_active = 1"
    );
    return rows;
  }

  async findSchedulerName(userId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT first_name, last_name FROM users WHERE id = ?',
      [userId]
    );
    if (!rows[0]) return null;
    return `${rows[0].first_name} ${rows[0].last_name}`.trim();
  }
}

module.exports = new InspectionRepository();
