/**
 * Inactivity check processor — Phase 2.
 *
 * Handles two job types on the inactivity-check queue:
 *
 * 1. `check-all` (no channelId): daily cron at 01:00 UTC — queries every
 *    active channel for every user and enqueues individual check jobs.
 *
 * 2. Per-channel check (channelId + userId): compares lastPostedAt against
 *    the posting goal window and sends a notification when overdue.
 *    Idempotent: deliverInApp dedupes on (userId, refType=inactivity, refId=channelId).
 */
import type { Job } from 'bullmq';
import type { InactivityCheckJobData } from '@channel-manager/shared';
import { Channel, User } from '../models';
import { deliverInApp, deliverEmail, deliverTelegram } from '../notifications/deliver';
import { inactivityCheckQueue } from '../queues';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Fan out one job per active channel across all users. */
async function dispatchAll(job: Job): Promise<void> {
  const channels = await Channel.find({ status: 'active' }).select('_id userId').lean();
  console.log(`[inactivity-check] Dispatching ${channels.length} channel checks`);

  for (const ch of channels) {
    const channelId = ch._id.toString();
    const userId = ch.userId.toString();
    await inactivityCheckQueue.add(
      'check-channel',
      { channelId, userId } satisfies InactivityCheckJobData,
      {
        // Deterministic jobId: today + channelId — prevents duplicate jobs if
        // the cron fires twice within the same day
        jobId: `inactivity-${channelId}-${new Date().toISOString().slice(0, 10)}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    );
  }
}

/** Check a single channel and notify if below posting goal. */
async function checkChannel(channelId: string, userId: string): Promise<void> {
  const channel = await Channel.findOne({ _id: channelId, userId }).lean();
  if (!channel || channel.status !== 'active') return;

  const perWeek = channel.postingGoal?.perWeek ?? 0;
  if (perWeek === 0) return; // no posting goal configured — nothing to check

  const expectedWindowMs = (7 / perWeek) * DAY_MS;
  const lastPosted = channel.lastPostedAt ? new Date(channel.lastPostedAt).getTime() : 0;

  if (Date.now() - lastPosted <= expectedWindowMs) return; // still within window

  const channelName = channel.name as string;
  const title = `Channel inactive: ${channelName}`;
  const body = `"${channelName}" hasn't posted recently. Your goal is ${perWeek} post(s)/week.`;
  const link = `/channels/${channelId}`;

  const user = await User.findById(userId).select('notificationPrefs').lean();
  const prefs = user?.notificationPrefs as
    | { inApp?: boolean; email?: boolean; telegram?: boolean }
    | undefined;

  if (!prefs || prefs.inApp !== false) {
    await deliverInApp(userId, title, body, link, 'inactivity', 'inactivity', channelId);
  }
  if (prefs?.email) {
    await deliverEmail(userId, title, `<p>${body}</p>`);
  }
  if (prefs?.telegram) {
    await deliverTelegram(userId, `<b>${title}</b>\n${body}`);
  }
}

export async function inactivityProcessor(job: Job<InactivityCheckJobData>): Promise<void> {
  // Daily cron dispatcher — fans out to per-channel jobs
  if (!job.data?.channelId && job.name === 'check-all') {
    console.log(`[inactivity-check] Dispatcher job ${job.id}`);
    await dispatchAll(job);
    return;
  }

  const { channelId, userId } = job.data;
  if (!channelId || !userId) {
    console.warn(`[inactivity-check] Job ${job.id} missing channelId or userId — skipping`);
    return;
  }

  console.log(`[inactivity-check] Job ${job.id} channel=${channelId}`);
  await checkChannel(channelId, userId);
}
