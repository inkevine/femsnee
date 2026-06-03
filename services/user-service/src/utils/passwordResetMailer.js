/**
 * user-service — password reset link email
 *
 * Who calls it:
 *   - user.controller forgotPassword (link built with FRONTEND_URL + token query)
 */

const { isSmtpConfigured, sendEmail } = require('./mailer');

/**
 * @param {string} email
 * @param {string} resetUrl - Full URL to SPA /reset-password?token=...
 */
async function sendPasswordResetEmail(email, resetUrl) {
  const subject = 'Reset your TZW LTD FEMS password';
  const text = `Hello,

We received a request to reset your password for TZW LTD Fire Extinguisher Management.

Open this link to choose a new password (valid for 1 hour):
${resetUrl}

If you did not request a reset, you can ignore this email.

— TZW LTD FEMS`;

  const html = `
    <p>Hello,</p>
    <p>We received a request to reset your password for <strong>TZW LTD Fire Extinguisher Management</strong>.</p>
    <p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#c41e3a;color:#fff;text-decoration:none;border-radius:6px;">Reset password</a></p>
    <p>Or copy this link into your browser:<br><a href="${resetUrl}">${resetUrl}</a></p>
    <p>This link expires in <strong>1 hour</strong>.</p>
    <p style="color:#666;font-size:14px;">If you did not request a reset, you can ignore this email.</p>
    <p>— TZW LTD FEMS</p>
  `;

  if (isSmtpConfigured()) {
    await sendEmail({ to: email, subject, text, html });
    return;
  }

  console.log(`[user-service][password-reset] SMTP not configured — ${email}: ${resetUrl}`);
}

module.exports = { sendPasswordResetEmail, isSmtpConfigured };
