/**
 * notification-service — inspection scheduled email templates
 *
 * Who calls it:
 *   - notification.controller createInternal when type=inspection and sendEmail=true
 */

const { sendEmail } = require('./mailer');

/**
 * Build subject/body from in-app notification copy + extinguisher metadata table.
 */
function buildInspectionEmail({ firstName, title, message, serialNumber, location, inspectionDate, inspectionTime }) {
  const greeting = firstName ? `Hello ${firstName},` : 'Hello,';
  const subject = title || 'Inspection scheduled — TZW LTD FEMS';
  const text = `${greeting}

${message}

Extinguisher: ${serialNumber}
Location: ${location}
Date: ${inspectionDate}
Time: ${inspectionTime}

Sign in to the Fire Extinguisher Management System to view details.

— TZW LTD FEMS`;

  const html = `
    <p>${greeting}</p>
    <p>${message}</p>
    <table style="border-collapse:collapse;margin:16px 0">
      <tr><td style="padding:4px 12px 4px 0;color:#666">Extinguisher</td><td><strong>${serialNumber}</strong></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Location</td><td>${location}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Date</td><td>${inspectionDate}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Time</td><td>${inspectionTime}</td></tr>
    </table>
    <p style="color:#666;font-size:14px">Sign in to FEMS to view this inspection in your dashboard.</p>
    <p>— TZW LTD FEMS</p>`;

  return { subject, text, html };
}

/**
 * @param {object} user - DB row with email, first_name
 * @param {object} payload - title, message, serialNumber, location, dates
 */
async function sendInspectionScheduledEmail(user, payload) {
  if (!user?.email) return false;
  const { subject, text, html } = buildInspectionEmail({
    firstName: user.first_name,
    ...payload,
  });
  return sendEmail({ to: user.email, subject, text, html });
}

module.exports = { sendInspectionScheduledEmail };
