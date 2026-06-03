/**
 * extinguisher-service — fire_extinguishers persistence (MySQL)
 *
 * Purpose:
 *   Data access for inventory list, CRUD, and detail view with related inspections/maintenance.
 *
 * Who calls it:
 *   - extinguisher.controller.js
 *
 * SQL notes:
 *   - LIMIT/OFFSET inlined as integers (MySQL prepared statement quirk with pagination)
 *   - buildWhereClause composes dynamic AND filters for search/filters
 */

const { getPool } = require('../../../../packages/shared');

class ExtinguisherRepository {
  /** Map snake_case DB row to API camelCase */
  mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      serialNumber: row.serial_number,
      location: row.location,
      type: row.type,
      size: row.size,
      installationDate: row.installation_date,
      expiryDate: row.expiry_date,
      status: row.status,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Build WHERE fragment and bound params for list query filters.
   *
   * @param {object} filters - search, status, type, location
   */
  buildWhereClause(filters) {
    let sql = 'WHERE 1=1';
    const params = [];

    if (filters.search) {
      sql += ' AND (serial_number LIKE ? OR location LIKE ?)';
      const term = `%${filters.search}%`;
      params.push(term, term);
    }
    if (filters.status) {
      sql += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }
    if (filters.location) {
      sql += ' AND location LIKE ?';
      params.push(`%${filters.location}%`);
    }

    return { sql, params };
  }

  /** Uniqueness check before INSERT */
  async findBySerial(serialNumber) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT id FROM fire_extinguishers WHERE serial_number = ?',
      [serialNumber]
    );
    return rows[0] || null;
  }

  async create(data) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO fire_extinguishers
        (serial_number, location, type, size, installation_date, expiry_date, status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.serialNumber,
        data.location,
        data.type,
        data.size,
        data.installationDate,
        data.expiryDate,
        data.status,
        data.notes ?? null,
        data.createdBy ?? null,
      ]
    );
    return this.findById(result.insertId);
  }

  /** Paginated list with search and filters */
  async findPaginated(filters) {
    const pool = getPool();
    const page = Math.max(1, parseInt(filters.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 10));
    const offset = (page - 1) * limit;

    const { sql: whereSql, params } = this.buildWhereClause(filters);

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM fire_extinguishers ${whereSql}`,
      params
    );
    const total = countRows[0].total;

    // Use direct template literals for LIMIT and OFFSET to avoid binary protocol bind parameter double/float type issues
    const [rows] = await pool.execute(
      `SELECT * FROM fire_extinguishers ${whereSql}
       ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return {
      items: rows.map((r) => this.mapRow(r)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM fire_extinguishers WHERE id = ?', [id]);
    return this.mapRow(rows[0]);
  }

  /**
   * Detail view including recent inspections and maintenance (cross-table reads).
   */
  async findDetailById(id) {
    const pool = getPool();
    const item = await this.findById(id);
    if (!item) return null;

    const [inspections] = await pool.execute(
      `SELECT id, inspection_date, inspection_time, status, result, findings
       FROM inspections WHERE extinguisher_id = ? ORDER BY inspection_date DESC LIMIT 10`,
      [id]
    );

    const [maintenance] = await pool.execute(
      `SELECT m.id, m.action_taken, m.maintenance_date, m.issues_identified, m.notes,
              u.first_name, u.last_name
       FROM maintenance_logs m
       JOIN users u ON u.id = m.inspector_id
       WHERE m.extinguisher_id = ? ORDER BY m.maintenance_date DESC LIMIT 10`,
      [id]
    );

    return {
      ...item,
      recentInspections: inspections.map((i) => ({
        id: i.id,
        inspectionDate: i.inspection_date,
        inspectionTime: i.inspection_time,
        status: i.status,
        result: i.result,
        findings: i.findings,
      })),
      recentMaintenance: maintenance.map((m) => ({
        id: m.id,
        actionTaken: m.action_taken,
        maintenanceDate: m.maintenance_date,
        issuesIdentified: m.issues_identified,
        notes: m.notes,
        inspectorName: `${m.first_name} ${m.last_name}`,
      })),
    };
  }

  /** Partial UPDATE — null COALESCE preserves omitted fields */
  async update(id, data) {
    const pool = getPool();
    await pool.execute(
      `UPDATE fire_extinguishers SET
        location = COALESCE(?, location),
        type = COALESCE(?, type),
        size = COALESCE(?, size),
        installation_date = COALESCE(?, installation_date),
        expiry_date = COALESCE(?, expiry_date),
        status = COALESCE(?, status),
        notes = COALESCE(?, notes)
       WHERE id = ?`,
      [
        data.location,
        data.type,
        data.size,
        data.installationDate,
        data.expiryDate,
        data.status,
        data.notes,
        id,
      ]
    );
    return this.findById(id);
  }

  async delete(id) {
    const pool = getPool();
    const [result] = await pool.execute('DELETE FROM fire_extinguishers WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = new ExtinguisherRepository();
