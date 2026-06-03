/**
 * notification-service — SMTP transport (nodemailer)
 *
 * Difference from user-service mailer:
 *   sendEmail returns false and logs when SMTP unset (non-throwing) so
 *   internal notification API still succeeds without email.
 */

const nodemailer = require('nodemailer');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: String(process.env.SMTP_PASS).replace(/\s/g, ''),
      },
    });
  }
  return transporter;
}

function getFromAddress() {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  return `TZW LTD FEMS <${from}>`;
}

async function sendEmail({ to, subject, text, html }) {
  const transport = getTransporter();
  if (!transport) {
    console.warn('[notification-service] SMTP not configured — email skipped for', to);
    return false;
  }
  await transport.sendMail({
    from: getFromAddress(),
    to,
    subject,
    text,
    html,
  });
  return true;
}

module.exports = { isSmtpConfigured, sendEmail };
