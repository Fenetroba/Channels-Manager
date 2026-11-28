/**
 * Daily digest processor — Phase 2.
 *
 * Handles two job names on the daily-digest queue:
 *
 * 1. `dispatch-digests` (no userId in data): repeatable cron job that runs
 *    every minute and enqueues per-user `user-digest` jobs for users whose
 *    configured digestTime matches the current UTC minute. The dispatch itself
 *    is idempotent: per-user jobs use a deterministic jobId so the same user
 *    cannot be enqueued twice for the same minute.
 *
 * 2. `user-digest` (userId present): builds a morning summary (tasks due
 *    today, overdue, posts scheduled, inactive channels) and sends it through
 *    the user's preferred notification channels. Sends nothing if empty.
 *    Idempotency: deliverInApp dedupes on (userId, refType=digest, refId=today).
 */
import type { Job } from 'bullmq';
import type { DigestJobData } from '@channel-manager/shared';
import { Task, ContentItem, Channel, User } from '../models';
import { deliverInApp, deliverEmail, deliverTelegram } from '../notifications/deliver';
import { dailyDigestQueue } from '../queues';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Dispatch per-user digest jobs to all users whose digestTime matches now (UTC). */
async function dispatchDigests(job: Job): Promise<void> {
  const users = await User.find({})
    .select('notificationPrefs.timezone _id')
    .lean();

  const nowUtc = new Date();
  const currentMin = nowUtc.getUTCHours() * 60 + nowUtc.getUTCMinutes();

  for (const u of users) {
    const prefs = u.notificationPrefs as
      | { digestTime?: string; inApp?: boolean; email?: boolean; telegram?: boolean }
      | undefined;
    const [h, m] = (prefs?.digestTime ?? '08:00').split(':').map(Number);

    // Phase 2: digestTime is interpreted as UTC. Timezone conversion is deferred.
    if (Number.isNaN(h) || Number.isNaN(m)) continue;
    if (currentMin !== h * 60 + m) continue;

    // Deterministic jobId: userId + today's date — prevents double dispatch
    // when the dispatcher retries or runs twice in the same minute.
    const dayKey = nowUtc.toISOString().slice(0, 10);
    await dailyDigestQueue.add('user-digest', { userId: u._id.toString() }, {
      jobId: `user-digest-${u._id}-${dayKey}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });
    console.log(`[daily-digest] Dispatched digest for user=${u._id}`);
  }
}

/** Build and send the digest for a single user. */
async function buildAndSendUserDigest(userId: string, job: Job<DigestJobData>): Promise<void> {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay.getTime() + DAY_MS - 1);
  const endOfWeek = new Date(startOfDay.getTime() + 7 * DAY_MS);

  const [dueToday, overdue, scheduledToday, activeChannels] = await Promise.all([
    Task.find({
      userId,
      dueAt: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'done' },
    }).lean(),
    Task.find({ userId, dueAt: { $lt: startOfDay }, status: { $ne: 'done' } }).lean(),
    ContentItem.find({
      userId,
      scheduledAt: { $gte: startOfDay, $lte: endOfDay },
      stage: 'scheduled',
    }).lean(),
    Channel.find({ userId, status: 'active' }).lean(),
  ]);

  // Compute channels below their posting goal
  const inactive = activeChannels.filter((c) => {
    const perWeek = c.postingGoal?.perWeek ?? 0;
    if (perWeek === 0) return false; // no goal set
    const expectedWindowMs = (7 / perWeek) * DAY_MS;
    const lastPosted = c.lastPostedAt ? new Date(c.lastPostedAt).getTime() : 0;
    return now.getTime() - lastPosted > expectedWindowMs;
  });

  // Build the digest — skip entirely if nothing to report
  const lines: string[] = [];
  if (dueToday.length > 0) lines.push(`📌 ${dueToday.length} task(s) due today`);
  if (overdue.length > 0) lines.push(`⚠️ ${overdue.length} overdue task(s)`);
  if (scheduledToday.length > 0) lines.push(`📅 ${scheduledToday.length} post(s) scheduled today`);
  if (inactive.length > 0) lines.push(`😴 ${inactive.length} channel(s) below posting goal`);

  if (lines.length === 0) {
    console.log(`[daily-digest] Nothing to report for user=${userId} — skipping`);
    return;
  }

  const title = 'Your daily digest';
  const body = lines.join('\n');
  // refId = today's date key, so the same digest is never written twice
  const dayKey = now.toISOString().slice(0, 10);

  const user = await User.findById(userId).select('notificationPrefs').lean();
  const prefs = user?.notificationPrefs as
    | { inApp?: boolean; email?: boolean; telegram?: boolean }
    | undefined;

  if (!prefs || prefs.inApp !== false) {
    await deliverInApp(userId, title, body, undefined, 'digest', 'digest', dayKey);
  }
  if (prefs?.email) {
    const html = `<h2>Daily Digest</h2><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>`;
    await deliverEmail(userId, title, html);
  }
  if (prefs?.telegram) {
    await deliverTelegram(userId, `<b>${title}</b>\n\n${body}`);
  }
}

export async function digestProcessor(job: Job<DigestJobData>): Promise<void> {
  // Cron dispatcher — no userId, runs every minute
  if (!job.data?.userId && job.name === 'dispatch-digests') {
    console.log(`[daily-digest] Dispatcher job ${job.id} — checking users`);
    await dispatchDigests(job);
    return;
  }

  const { userId } = job.data;
  if (!userId) {
    console.warn(`[daily-digest] Job ${job.id} (${job.name}) has no userId — skipping`);
    return;
  }

  console.log(`[daily-digest] Building digest for user=${userId} (job ${job.id})`);
  await buildAndSendUserDigest(userId, job);
}
