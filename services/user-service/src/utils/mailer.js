/**
 * user-service — SMTP transport wrapper (nodemailer)
 *
 * Purpose:
 *   Shared email sender for OTP, password reset, and inspector invite mailers.
 *
 * Configuration:
 *   SMTP_USER, SMTP_PASS required; SMTP_HOST/PORT/SECURE optional (Gmail defaults).
 *
 * Dev behavior:
 *   When SMTP not configured, specialized mailers log to console instead of throwing.
 */

const nodemailer = require('nodemailer');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Lazy singleton transporter — created on first send when credentials exist */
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

/**
 * Send HTML + plain text email; throws if SMTP not configured.
 */
async function sendEmail({ to, subject, text, html }) {
  const transport = getTransporter();
  if (!transport) {
    throw new Error('SMTP is not configured (set SMTP_USER and SMTP_PASS in .env)');
  }

  await transport.sendMail({
    from: getFromAddress(),
    to,
    subject,
    text,
    html,
  });
}

module.exports = {
  isSmtpConfigured,
  sendEmail,
};
