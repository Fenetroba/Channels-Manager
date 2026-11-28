import { dailyDigestQueue, inactivityCheckQueue, recurringTasksQueue } from '../queues';

/**
 * Register all repeatable jobs.
 * Called once at worker startup.
 * Per-user digest jobs are added/updated when user preferences change (Phase 2).
 */
export async function registerRepeatableJobs(): Promise<void> {
  // Daily inactivity check — runs at 01:00 UTC every day
  await inactivityCheckQueue.add(
    'check-all',
    {},
    {
      repeat: { pattern: '0 1 * * *' },
      jobId: 'inactivity-check-daily',
    },
  );

  // Recurring task generation — runs at 00:30 UTC every day
  await recurringTasksQueue.add(
    'generate-all',
    {},
    {
      repeat: { pattern: '30 0 * * *' },
      jobId: 'recurring-tasks-daily',
    },
  );

  // Daily digest scheduler — runs every minute to dispatch per-user digest jobs
  // based on each user's digestTime in their local timezone (Phase 2 implementation)
  await dailyDigestQueue.add(
    'dispatch-digests',
    {},
    {
      repeat: { pattern: '* * * * *' },
      jobId: 'daily-digest-dispatcher',
    },
  );

  console.log('✅ Repeatable jobs registered');
}
