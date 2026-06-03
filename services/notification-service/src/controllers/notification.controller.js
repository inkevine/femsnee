/**
 * notification-service — notification controller
 *
 * Purpose:
 *   Persist in-app notifications; optionally send inspection emails when
 *   createInternal receives sendEmail + emailMeta.
 *
 * Who calls it:
 *   - SPA via gateway (list, mark read)
 *   - inspection-service notification.client (createInternal)
 */

const { success } = require('../../../../packages/shared');
const notificationRepository = require('../repositories/notification.repository');
const userRepository = require('../repositories/user.repository');
const { sendInspectionScheduledEmail } = require('../utils/inspectionEmail');

class NotificationController {
  /**
   * POST /internal — insert notification row; optional SMTP for inspection type.
   */
  async createInternal(req, res) {
    const { userId, title, message, type = 'system', relatedId, sendEmail, emailMeta } = req.body;
    const id = await notificationRepository.create({
      userId,
      title,
      message,
      type,
      relatedId: relatedId || null,
    });

    // Email is best-effort — failure logged, API still returns 201 with notification id
    if (sendEmail && type === 'inspection' && emailMeta) {
      try {
        const user = await userRepository.findById(userId);
        if (user) {
          await sendInspectionScheduledEmail(user, {
            title,
            message,
            serialNumber: emailMeta.serialNumber,
            location: emailMeta.location,
            inspectionDate: emailMeta.inspectionDate,
            inspectionTime: emailMeta.inspectionTime,
          });
        }
      } catch (mailErr) {
        console.warn('[notification-service] inspection email failed:', mailErr.message);
      }
    }

    return success(res, { id }, 201);
  }

  /**
   * GET / — current user's notifications; ?unread=true filters is_read=0.
   */
  async list(req, res) {
    const unreadOnly = req.query.unread === 'true';
    const rows = await notificationRepository.findByUser(req.user.id, unreadOnly);
    return success(
      res,
      rows.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        isRead: !!n.is_read,
        relatedId: n.related_id,
        createdAt: n.created_at,
      }))
    );
  }

  /**
   * PUT /:id/read — scoped to req.user.id so users cannot mark others' notifications.
   */
  async markRead(req, res) {
    await notificationRepository.markRead(req.params.id, req.user.id);
    return success(res, { message: 'Marked as read' });
  }
}

module.exports = new NotificationController();
