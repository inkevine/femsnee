/**
 * inspection-service — inspection scheduled notification orchestration
 *
 * Purpose:
 *   After POST schedule succeeds, determine recipient user IDs and call
 *   notification-service for each (in-app + email via sendEmail flag).
 *
 * Recipient logic:
 *   - Assigned inspector OR all active inspectors if unassigned
 *   - Scheduler (always)
 *   - All active admins
 *
 * Message copy varies by recipient role (assigned vs admin vs scheduler).
 */

const inspectionRepository = require('../repositories/inspection.repository');
const { sendNotification } = require('./notification.client');

function formatDate(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function formatTime(value) {
  if (!value) return '';
  const s = String(value);
  return s.length >= 5 ? s.slice(0, 5) : s;
}

/**
 * Notify relevant personnel when an inspection is scheduled (in-app + email via notification-service).
 */
async function notifyInspectionScheduled({
  inspectionId,
  serialNumber,
  location,
  inspectionDate,
  inspectionTime,
  scheduledByUserId,
  assignedInspectorId,
  schedulerName,
}) {
  const recipientIds = new Set();
  const dateLabel = formatDate(inspectionDate);
  const timeLabel = formatTime(inspectionTime);

  if (assignedInspectorId) {
    recipientIds.add(assignedInspectorId);
  } else {
    // No assignee — notify entire active inspector pool
    const inspectors = await inspectionRepository.findActiveInspectors();
    inspectors.forEach((i) => recipientIds.add(i.id));
  }

  recipientIds.add(scheduledByUserId);

  const admins = await inspectionRepository.findActiveAdmins();
  admins.forEach((a) => recipientIds.add(a.id));

  const emailMeta = {
    serialNumber,
    location,
    inspectionDate: dateLabel,
    inspectionTime: timeLabel,
  };

  const notifyTasks = [...recipientIds].map(async (userId) => {
    let title;
    let message;

    if (userId === assignedInspectorId) {
      title = 'Inspection assigned to you';
      message = `You are assigned to inspect ${serialNumber} at ${location} on ${dateLabel} at ${timeLabel}.`;
    } else if (userId === scheduledByUserId) {
      title = 'Inspection scheduled';
      message = schedulerName
        ? `You (${schedulerName}) scheduled an inspection for ${serialNumber} at ${location} on ${dateLabel} at ${timeLabel}.`
        : `You scheduled an inspection for ${serialNumber} at ${location} on ${dateLabel} at ${timeLabel}.`;
    } else if (admins.some((a) => a.id === userId)) {
      title = 'New inspection scheduled';
      message = `Inspection for ${serialNumber} (${location}) on ${dateLabel} at ${timeLabel}${assignedInspectorId ? ' — inspector assigned' : ' — awaiting inspector'}.`;
    } else {
      title = 'Inspection scheduled';
      message = `Inspection for ${serialNumber} at ${location} on ${dateLabel} at ${timeLabel}.`;
    }

    await sendNotification({
      userId,
      title,
      message,
      type: 'inspection',
      relatedId: inspectionId,
      sendEmail: true,
      emailMeta,
    });
  });

  await Promise.all(notifyTasks);
}

module.exports = { notifyInspectionScheduled };
