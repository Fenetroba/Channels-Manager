/**
 * Notification delivery processor — Phase 2.
 *
 * Routes a single notification to one delivery channel (inApp, email,
 * telegram, push). Enqueueing separate jobs per channel means each delivery
 * retries independently without blocking the others.
 */
import type { Job } from 'bullmq';
import type { NotificationJobData } from '@channel-manager/shared';
import { deliverInApp, deliverEmail, deliverTelegram } from '../notifications/deliver';

export async function notificationProcessor(job: Job<NotificationJobData>): Promise<void> {
  const { userId, channel, title, body, link } = job.data;
  console.log(`[notifications] Job ${job.id} channel=${channel} user=${userId}`);

  switch (channel) {
    case 'inApp':
      await deliverInApp(userId, title, body, link);
      break;

    case 'email':
      await deliverEmail(userId, title, `<p>${body}</p>`);
      break;

    case 'telegram':
      await deliverTelegram(userId, `<b>${title}</b>\n${body}`);
      break;

    case 'push':
      // Push notifications are Phase 4 — log a warning and skip gracefully
      console.warn(`[notifications] Push channel not yet implemented (Job ${job.id})`);
      break;

    default: {
      // `channel` is typed as NotificationChannel, so this is a compile-time
      // exhaustiveness guard. At runtime, unknown values are logged but not
      // thrown so the job completes rather than retrying forever.
      const _exhaustive: never = channel;
      console.warn(`[notifications] Unknown delivery channel: ${String(_exhaustive)} (Job ${job.id})`);
    }
  }
}
