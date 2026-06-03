/**
 * inspection-service — HTTP client to notification microservice
 *
 * Purpose:
 *   Inter-service communication: POST /internal to create in-app notifications
 *   and optionally trigger inspection emails.
 *
 * Who calls it:
 *   - inspectionNotifications.js after scheduling
 *
 * Security note:
 *   /internal has no JWT — must only be reachable on private network / Docker network.
 *   NOT exposed through api-gateway in production configs.
 */

const axios = require('axios');

const NOTIFICATION_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';

/**
 * Fire-and-forget notification create; logs warning on failure (does not fail schedule API).
 *
 * @param {object} params - userId, title, message, type, relatedId, sendEmail, emailMeta
 */
async function sendNotification({
  userId,
  title,
  message,
  type,
  relatedId,
  sendEmail = false,
  emailMeta,
}) {
  try {
    await axios.post(`${NOTIFICATION_URL}/internal`, {
      userId,
      title,
      message,
      type: type || 'system',
      relatedId,
      sendEmail: !!sendEmail,
      emailMeta: emailMeta || null,
    });
  } catch (err) {
    console.warn('[inspection-service] notification failed:', err.message);
  }
}

module.exports = { sendNotification };
