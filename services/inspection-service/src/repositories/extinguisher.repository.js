/**
 * inspection-service — minimal extinguisher lookup (MySQL)
 *
 * Purpose:
 *   Lightweight existence check before scheduling inspections or maintenance.
 *   Full extinguisher CRUD lives in extinguisher-service.
 *
 * Who calls it:
 *   - inspection.controller, maintenance.controller
 */

const { getPool } = require('../../../../packages/shared');

class ExtinguisherRepository {
  /**
   * @param {number|string} id
   * @returns {Promise<{id, serial_number, location}|null>}
   */
  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT id, serial_number, location FROM fire_extinguishers WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }
}

module.exports = new ExtinguisherRepository();
