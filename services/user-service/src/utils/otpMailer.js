/**
 * user-service — registration OTP email template
 *
 * Who calls it:
 *   - user.controller sendRegistrationOtp
 *
 * Dev fallback:
 *   Logs OTP to console when SMTP unset (controller may also return devOtp in JSON).
 */

const { isSmtpConfigured, sendEmail } = require('./mailer');

/**
 * @param {string} email
 * @param {string} code - Plain 6-digit OTP (only in email, never stored plain in DB)
 * @param {{ firstName?: string }} [options]
 */
async function sendRegistrationOtp(email, code, { firstName } = {}) {
  const greeting = firstName ? `Hi ${firstName},` : 'Hello,';
  const subject = 'Your TZW LTD FEMS verification code';
  const text = `${greeting}

Your verification code for TZW LTD Fire Extinguisher Management is:

${code}

This code expires in 10 minutes. If you did not request this, you can ignore this email.

— TZW LTD FEMS`;

  const html = `
    <p>${greeting}</p>
    <p>Your verification code for <strong>TZW LTD Fire Extinguisher Management</strong> is:</p>
    <p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:24px 0;">${code}</p>
    <p>This code expires in <strong>10 minutes</strong>.</p>
    <p style="color:#666;font-size:14px;">If you did not request this, you can ignore this email.</p>
    <p>— TZW LTD FEMS</p>
  `;

  if (isSmtpConfigured()) {
    await sendEmail({ to: email, subject, text, html });
    return;
  }

  console.log(`[user-service][OTP] SMTP not configured — ${email}: ${code}`);
}

module.exports = { sendRegistrationOtp, isSmtpConfigured };
