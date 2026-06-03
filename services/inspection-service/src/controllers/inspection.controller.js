/**
 * inspection-service — inspection controller
 *
 * Purpose:
 *   Schedule inspections, list with role-based scoping, mark complete with result.
 *
 * Side effects:
 *   schedule() triggers notifyInspectionScheduled → notification-service
 */

const { AppError, success } = require('../../../../packages/shared');
const inspectionRepository = require('../repositories/inspection.repository');
const extinguisherRepository = require('../repositories/extinguisher.repository');
const { notifyInspectionScheduled } = require('../services/inspectionNotifications');

class InspectionController {
  /**
   * POST /inspections — create pending inspection and notify stakeholders.
   */
  async schedule(req, res) {
    const { extinguisherId, inspectionDate, inspectionTime, assignedInspectorId } = req.body;

    const ext = await extinguisherRepository.findById(extinguisherId);
    if (!ext) throw new AppError('Extinguisher not found', 404);

    const inspection = await inspectionRepository.create({
      extinguisherId,
      scheduledBy: req.user.id,
      assignedInspectorId: assignedInspectorId || null,
      inspectionDate,
      inspectionTime,
    });

    const schedulerName = await inspectionRepository.findSchedulerName(req.user.id);
    // Fire-and-forget style await — failures in notification client are logged only
    await notifyInspectionScheduled({
      inspectionId: inspection.id,
      serialNumber: inspection.serialNumber,
      location: inspection.location,
      inspectionDate,
      inspectionTime,
      scheduledByUserId: req.user.id,
      assignedInspectorId: assignedInspectorId || null,
      schedulerName,
    });

    return success(res, inspection, 201);
  }

  /**
   * GET /inspections — paginated list; end-users only see inspections they scheduled.
   */
  async list(req, res) {
    const filters = {
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
      search: req.query.search,
    };

    // RBAC at data layer: role "user" is not admin/inspector — limit to own history
    if (req.user.role === 'user') {
      filters.scheduledBy = req.user.id;
    }

    const result = await inspectionRepository.findPaginated(filters);
    return success(res, result);
  }

  /**
   * PUT /inspections/:id/complete — set status completed, result, findings, completed_at.
   */
  async complete(req, res) {
    const updated = await inspectionRepository.complete(req.params.id, {
      result: req.body.result,
      findings: req.body.findings,
    });
    if (!updated) throw new AppError('Inspection not found or already completed', 404);

    const inspection = await inspectionRepository.findById(req.params.id);
    return success(res, inspection);
  }
}

module.exports = new InspectionController();
