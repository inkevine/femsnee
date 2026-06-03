/**
 * inspection-service — maintenance log controller
 *
 * Purpose:
 *   Record field maintenance actions; optionally flag extinguisher status maintenance.
 *
 * Who calls it:
 *   - maintenance.routes.js (inspectors with maintenance.create permission)
 */

const { AppError, success } = require('../../../../packages/shared');
const maintenanceRepository = require('../repositories/maintenance.repository');
const extinguisherRepository = require('../repositories/extinguisher.repository');

class MaintenanceController {
  /**
   * POST /maintenance — log work performed by current inspector (req.user.id).
   */
  async create(req, res) {
    const { extinguisherId, actionTaken, maintenanceDate, issuesIdentified, notes } = req.body;

    const ext = await extinguisherRepository.findById(extinguisherId);
    if (!ext) throw new AppError('Extinguisher not found', 404);

    const log = await maintenanceRepository.create({
      extinguisherId,
      inspectorId: req.user.id,
      actionTaken,
      maintenanceDate,
      issuesIdentified: issuesIdentified || null,
      notes: notes || null,
    });

    // Business rule: reported issues move asset into maintenance status
    if (issuesIdentified) {
      await maintenanceRepository.setExtinguisherMaintenance(extinguisherId);
    }

    return success(
      res,
      {
        id: log.id,
        extinguisherId: log.extinguisher_id,
        inspectorId: log.inspector_id,
        actionTaken: log.action_taken,
        maintenanceDate: log.maintenance_date,
        issuesIdentified: log.issues_identified,
        notes: log.notes,
        createdAt: log.created_at,
      },
      201
    );
  }

  /**
   * GET /maintenance — optional filter ?extinguisherId=
   */
  async list(req, res) {
    const rows = await maintenanceRepository.findAll(req.query.extinguisherId);
    return success(
      res,
      rows.map((r) => ({
        id: r.id,
        extinguisherId: r.extinguisher_id,
        serialNumber: r.serial_number,
        inspectorName: `${r.first_name} ${r.last_name}`,
        actionTaken: r.action_taken,
        maintenanceDate: r.maintenance_date,
        issuesIdentified: r.issues_identified,
        notes: r.notes,
        createdAt: r.created_at,
      }))
    );
  }
}

module.exports = new MaintenanceController();
