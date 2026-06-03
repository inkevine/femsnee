/**
 * reporting-service — cross-table analytics SQL (MySQL)
 *
 * Purpose:
 *   Read-only aggregations and export row sets. Shares DB with other services.
 *
 * Side effects:
 *   getInspectionReport() UPDATEs pending rows past inspection_date to overdue.
 */

const { getPool } = require('../../../../packages/shared');

class ReportRepository {
  /**
   * Inventory dashboard metrics; optional period filter for "added" counts.
   *
   * @param {'daily'|'monthly'|'yearly'|undefined} period
   */
  async getInventorySummary(period) {
    const pool = getPool();
    const [total] = await pool.execute('SELECT COUNT(*) as count FROM fire_extinguishers');
    const [byStatus] = await pool.execute(
      'SELECT status, COUNT(*) as count FROM fire_extinguishers GROUP BY status'
    );
    const [byType] = await pool.execute(
      'SELECT type, COUNT(*) as count FROM fire_extinguishers GROUP BY type'
    );

    let periodSummary = null;
    if (period === 'daily') {
      const [r] = await pool.execute(
        'SELECT COUNT(*) as added FROM fire_extinguishers WHERE DATE(created_at) = CURDATE()'
      );
      periodSummary = { period: 'daily', addedToday: r[0].added };
    } else if (period === 'monthly') {
      const [r] = await pool.execute(
        `SELECT COUNT(*) as added FROM fire_extinguishers
         WHERE YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE())`
      );
      periodSummary = { period: 'monthly', addedThisMonth: r[0].added };
    } else if (period === 'yearly') {
      const [r] = await pool.execute(
        'SELECT COUNT(*) as added FROM fire_extinguishers WHERE YEAR(created_at) = YEAR(CURDATE())'
      );
      periodSummary = { period: 'yearly', addedThisYear: r[0].added };
    }

    return {
      total: total[0].count,
      byStatus: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: r.count }), {}),
      byType: byType.reduce((acc, r) => ({ ...acc, [r.type]: r.count }), {}),
      periodSummary,
    };
  }

  /**
   * Inspection KPIs — mutates overdue status then returns counts + recent list.
   */
  async getInspectionReport() {
    const pool = getPool();
    await pool.execute(
      `UPDATE inspections SET status = 'overdue'
       WHERE status = 'pending' AND inspection_date < CURDATE()`
    );

    const [pending] = await pool.execute(
      "SELECT COUNT(*) as count FROM inspections WHERE status = 'pending'"
    );
    const [completed] = await pool.execute(
      "SELECT COUNT(*) as count FROM inspections WHERE status = 'completed'"
    );
    const [overdue] = await pool.execute(
      "SELECT COUNT(*) as count FROM inspections WHERE status = 'overdue'"
    );
    const [recent] = await pool.execute(
      `SELECT i.id, e.serial_number, i.inspection_date, i.status, i.result
       FROM inspections i JOIN fire_extinguishers e ON e.id = i.extinguisher_id
       ORDER BY i.inspection_date DESC LIMIT 20`
    );

    return {
      pending: pending[0].count,
      completed: completed[0].count,
      overdue: overdue[0].count,
      recent,
    };
  }

  /**
   * Compliance: expired assets, upcoming 90-day expirations, compliance rate %.
   */
  async getComplianceReport() {
    const pool = getPool();
    const [expired] = await pool.execute(
      `SELECT id, serial_number, location, expiry_date FROM fire_extinguishers
       WHERE expiry_date < CURDATE() OR status = 'expired'`
    );
    const [upcoming] = await pool.execute(
      `SELECT id, serial_number, location, expiry_date FROM fire_extinguishers
       WHERE expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 90 DAY)
       AND status = 'active'`
    );
    const [total] = await pool.execute('SELECT COUNT(*) as count FROM fire_extinguishers');
    const compliant = total[0].count - expired.length;

    return {
      complianceRate: total[0].count > 0 ? Math.round((compliant / total[0].count) * 100) : 100,
      expiredCount: expired.length,
      upcomingExpirations: upcoming.length,
      expired,
      upcoming,
    };
  }

  async getMaintenanceReport() {
    const pool = getPool();
    const [total] = await pool.execute('SELECT COUNT(*) as count FROM maintenance_logs');
    const [recent] = await pool.execute(
      `SELECT m.id, e.serial_number, m.action_taken, m.maintenance_date, m.issues_identified
       FROM maintenance_logs m
       JOIN fire_extinguishers e ON e.id = m.extinguisher_id
       ORDER BY m.maintenance_date DESC LIMIT 20`
    );
    const [frequency] = await pool.execute(
      `SELECT e.serial_number, COUNT(m.id) as maintenance_count
       FROM fire_extinguishers e
       LEFT JOIN maintenance_logs m ON m.extinguisher_id = e.id
       GROUP BY e.id ORDER BY maintenance_count DESC LIMIT 10`
    );

    return {
      totalMaintenanceRecords: total[0].count,
      recentActivities: recent,
      maintenanceFrequency: frequency,
    };
  }

  /**
   * Flat row arrays for CSV/PDF export — one config per reportType key.
   *
   * @param {string} reportType - inventory | inspections | compliance | maintenance
   */
  async getExportData(reportType) {
    const pool = getPool();
    const queries = {
      inventory: {
        headers: ['Serial', 'Location', 'Type', 'Size', 'Status', 'Expiry'],
        sql: 'SELECT serial_number, location, type, size, status, expiry_date FROM fire_extinguishers',
        map: (r) => [r.serial_number, r.location, r.type, r.size, r.status, r.expiry_date],
      },
      inspections: {
        headers: ['Serial', 'Date', 'Time', 'Status', 'Result'],
        sql: `SELECT e.serial_number, i.inspection_date, i.inspection_time, i.status, i.result
              FROM inspections i JOIN fire_extinguishers e ON e.id = i.extinguisher_id`,
        map: (r) => [
          r.serial_number,
          r.inspection_date,
          r.inspection_time,
          r.status,
          r.result || 'N/A',
        ],
      },
      compliance: {
        headers: ['Serial', 'Location', 'Expiry', 'Status'],
        sql: 'SELECT serial_number, location, expiry_date, status FROM fire_extinguishers ORDER BY expiry_date',
        map: (r) => [r.serial_number, r.location, r.expiry_date, r.status],
      },
      maintenance: {
        headers: ['Serial', 'Action', 'Date', 'Issues'],
        sql: `SELECT e.serial_number, m.action_taken, m.maintenance_date, m.issues_identified
              FROM maintenance_logs m JOIN fire_extinguishers e ON e.id = m.extinguisher_id`,
        map: (r) => [
          r.serial_number,
          r.action_taken,
          r.maintenance_date,
          r.issues_identified || 'None',
        ],
      },
    };

    const config = queries[reportType];
    const [rows] = await pool.execute(config.sql);
    return {
      headers: config.headers,
      rows: rows.map(config.map),
      title: `TZW LTD - ${reportType} Report`,
    };
  }
}

module.exports = new ReportRepository();
