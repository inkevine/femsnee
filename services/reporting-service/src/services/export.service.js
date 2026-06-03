/**
 * reporting-service — PDF and CSV export generation
 *
 * Purpose:
 *   Stream file downloads directly to HTTP response (Content-Disposition attachment).
 *
 * Who calls it:
 *   - report.controller export()
 *
 * Libraries:
 *   - @fast-csv/format for CSV rows
 *   - pdfkit for simple tabular PDF (first 50 rows in PDF for size)
 */

const PDFDocument = require('pdfkit');
const { format } = require('@fast-csv/format');

class ExportService {
  /**
   * Stream CSV with header row from column names.
   */
  exportCsv(res, { headers, rows, reportType }) {
    const timestamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${reportType}-report-${timestamp}.csv"`
    );

    const csvStream = format({ headers: true });
    csvStream.pipe(res);
    rows.forEach((row) => {
      const record = {};
      headers.forEach((h, i) => {
        record[h] = row[i];
      });
      csvStream.write(record);
    });
    csvStream.end();
  }

  /**
   * Stream PDF — branded header + pipe-delimited rows (truncated at 50).
   */
  exportPdf(res, { headers, rows, title, reportType }) {
    const timestamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${reportType}-report-${timestamp}.pdf"`
    );

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);
    doc.fontSize(18).text('TZW LTD — Fire Extinguisher Management', { align: 'center' });
    doc.fontSize(14).text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();
    doc.font('Helvetica-Bold').text(headers.join(' | '));
    doc.font('Helvetica');
    rows.slice(0, 50).forEach((row) => doc.text(row.join(' | ')));
    if (rows.length > 50) doc.text(`... and ${rows.length - 50} more rows`);
    doc.end();
  }
}

module.exports = new ExportService();
