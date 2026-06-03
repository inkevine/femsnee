/**
 * reporting-service — report controller
 *
 * Purpose:
 *   Thin HTTP layer over report.repository SQL aggregations and export.service
 *   streaming responses for CSV/PDF downloads.
 *
 * Who calls it:
 *   - report.routes.js via api-gateway /api/reports/*
 */

const { AppError, success } = require('../../../../packages/shared');
const reportRepository = require('../repositories/report.repository');
const exportService = require('../services/export.service');

const VALID_TYPES = ['inventory', 'inspections', 'compliance', 'maintenance'];

class ReportController {
  /**
   * GET /inventory?period=daily|monthly|yearly — counts and optional period adds.
   */
  async inventory(req, res) {
    const data = await reportRepository.getInventorySummary(req.query.period);
    return success(res, { ...data, generatedAt: new Date().toISOString() });
  }

  /**
   * GET /inspections — pending/completed/overdue counts; marks overdue before read.
   */
  async inspections(req, res) {
    const data = await reportRepository.getInspectionReport();
    return success(res, { ...data, generatedAt: new Date().toISOString() });
  }

  /** GET /compliance — expiry-based compliance rate and lists */
  async compliance(req, res) {
    const data = await reportRepository.getComplianceReport();
    return success(res, { ...data, generatedAt: new Date().toISOString() });
  }

  /** GET /maintenance — log totals and frequency top 10 */
  async maintenance(req, res) {
    const data = await reportRepository.getMaintenanceReport();
    return success(res, { ...data, generatedAt: new Date().toISOString() });
  }

  /**
   * GET /export/:reportType?format=pdf|csv — attachment download (not JSON).
   */
  async export(req, res) {
    const { reportType } = req.params;
    const exportFormat = (req.query.format || 'csv').toLowerCase();

    if (!VALID_TYPES.includes(reportType)) {
      throw new AppError('Invalid report type', 400);
    }
    if (!['pdf', 'csv'].includes(exportFormat)) {
      throw new AppError('Format must be pdf or csv', 400);
    }

    const data = await reportRepository.getExportData(reportType);

    if (exportFormat === 'csv') {
      return exportService.exportCsv(res, { ...data, reportType });
    }
    return exportService.exportPdf(res, { ...data, reportType });
  }
}

module.exports = new ReportController();
