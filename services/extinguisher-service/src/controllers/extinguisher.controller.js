/**
 * extinguisher-service — inventory controller
 *
 * Purpose:
 *   HTTP handlers for fire_extinguishers CRUD and paginated search.
 *
 * Who calls it:
 *   - extinguisher.routes.js via api-gateway
 *
 * Business rules:
 *   - serial_number globally unique (409 on duplicate)
 *   - created_by set from JWT user id on create
 */

const { AppError, success } = require('../../../../packages/shared');
const extinguisherRepository = require('../repositories/extinguisher.repository');

class ExtinguisherController {
  /**
   * POST / — insert new extinguisher after serial uniqueness check.
   */
  async create(req, res) {
    const body = req.body;
    if (await extinguisherRepository.findBySerial(body.serialNumber)) {
      throw new AppError('Serial number already exists', 409);
    }

    const item = await extinguisherRepository.create({
      ...body,
      createdBy: req.user.id,
    });
    return success(res, item, 201);
  }

  /**
   * GET / — paginated inventory with optional filters from query string.
   */
    async list(req, res) {
    // Parse strings to base-10 integers and set default fallbacks
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    
    // Calculate the raw numeric offset for your database query
    const offset = (page - 1) * limit;

    const result = await extinguisherRepository.findPaginated({
      limit,
      offset,
      search: req.query.search,
      status: req.query.status,
      type: req.query.type,
      location: req.query.location,
    });
    return success(res, result);
  }


  /** GET /:id — single row mapped to camelCase API shape */
  async getById(req, res) {
    const item = await extinguisherRepository.findById(req.params.id);
    if (!item) throw new AppError('Extinguisher not found', 404);
    return success(res, item);
  }

  /**
   * GET /:id/detail — includes last 10 inspections and maintenance logs.
   */
  async getDetail(req, res) {
    const detail = await extinguisherRepository.findDetailById(req.params.id);
    if (!detail) throw new AppError('Extinguisher not found', 404);
    return success(res, detail);
  }

  /**
   * PUT /:id — partial update via COALESCE in repository SQL.
   */
  async update(req, res) {
    const existing = await extinguisherRepository.findById(req.params.id);
    if (!existing) throw new AppError('Extinguisher not found', 404);

    const item = await extinguisherRepository.update(req.params.id, {
      location: req.body.location || null,
      type: req.body.type || null,
      size: req.body.size || null,
      installationDate: req.body.installationDate || null,
      expiryDate: req.body.expiryDate || null,
      status: req.body.status || null,
      notes: req.body.notes !== undefined ? req.body.notes : null,
    });
    return success(res, item);
  }

  /** DELETE /:id — hard delete row */
  async remove(req, res) {
    const deleted = await extinguisherRepository.delete(req.params.id);
    if (!deleted) throw new AppError('Extinguisher not found', 404);
    return success(res, { message: 'Extinguisher deleted successfully' });
  }
}

module.exports = new ExtinguisherController();
