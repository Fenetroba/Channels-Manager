/**
 * Reminder processor — Phase 2.
 *
 * Sends a reminder notification for a task or a scheduled content item.
 * Idempotent: deliverInApp deduplicates on (userId, refType, refId).
 */
import type { Job } from 'bullmq';
import type { ReminderJobData } from '@channel-manager/shared';
import { Task, ContentItem, User } from '../models';
import { deliverInApp, deliverEmail, deliverTelegram } from '../notifications/deliver';

export async function reminderProcessor(job: Job<ReminderJobData>): Promise<void> {
  const { userId, taskId, contentItemId } = job.data;
  console.log(`[reminder] Job ${job.id} user=${userId} task=${taskId ?? '-'} content=${contentItemId ?? '-'}`);

  let title = '';
  let body = '';
  let link: string | undefined;
  let refId: string | undefined;
  let refType: string | undefined;

  if (taskId) {
    const task = await Task.findOne({ _id: taskId, userId }).lean();
    if (!task) {
      // Task was deleted after job was enqueued — nothing to do
      console.log(`[reminder] Task ${taskId} not found or not owned by user=${userId} — skipping`);
      return;
    }

    title = `Task due: ${task.title as string}`;
    body = task.dueAt
      ? `Your task "${task.title as string}" is due at ${new Date(task.dueAt as Date).toLocaleString()}.`
      : `Reminder for task "${task.title as string}".`;
    link = `/tasks/${taskId}`;
    refType = 'task';
    refId = taskId;
  } else if (contentItemId) {
    const item = await ContentItem.findOne({ _id: contentItemId, userId }).lean();
    if (!item) {
      console.log(`[reminder] ContentItem ${contentItemId} not found or not owned by user=${userId} — skipping`);
      return;
    }

    title = `Scheduled post: ${item.title as string}`;
    body = item.scheduledAt
      ? `Your post "${item.title as string}" is scheduled for ${new Date(item.scheduledAt as Date).toLocaleString()}.`
      : `Your post "${item.title as string}" is scheduled soon.`;
    link = `/content/${contentItemId}`;
    refType = 'contentItem';
    refId = contentItemId;
  } else {
    console.warn(`[reminder] Job ${job.id} has neither taskId nor contentItemId — skipping`);
    return;
  }

  const user = await User.findById(userId).select('notificationPrefs').lean();
  const prefs = user?.notificationPrefs as
    | { inApp?: boolean; email?: boolean; telegram?: boolean }
    | undefined;

  // Default to inApp = true when prefs are absent
  if (!prefs || prefs.inApp !== false) {
    await deliverInApp(userId, title, body, link, 'reminder', refType, refId);
  }
  if (prefs?.email) {
    await deliverEmail(userId, title, `<p>${body}</p>`);
  }
  if (prefs?.telegram) {
    await deliverTelegram(userId, `<b>${title}</b>\n${body}`);
  }
}
