import './loadEnv'; // must be first — loads root .env before Zod validation
import './config/env'; // validate env — exits if invalid
import { Worker } from 'bullmq';
import { QUEUE_NAMES } from '@channel-manager/shared';
import { redisConnection } from './config/redis';
import { connectDB } from './config/db';
import { registerRepeatableJobs } from './schedulers';

import { reminderProcessor } from './processors/reminder.processor';
import { digestProcessor } from './processors/digest.processor';
import { inactivityProcessor } from './processors/inactivity.processor';
import { analyticsSyncProcessor } from './processors/analyticsSync.processor';
import { notificationProcessor } from './processors/notification.processor';
import { recurringTasksProcessor } from './processors/recurringTasks.processor';

/** Standard job options applied to every worker */
const workerDefaults = {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential' as const, delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
};

async function main() {
  await connectDB();

  const workers = [
    new Worker(QUEUE_NAMES.reminders, reminderProcessor, workerDefaults),
    new Worker(QUEUE_NAMES.dailyDigest, digestProcessor, workerDefaults),
    new Worker(QUEUE_NAMES.inactivityCheck, inactivityProcessor, workerDefaults),
    new Worker(QUEUE_NAMES.analyticsSync, analyticsSyncProcessor, workerDefaults),
    new Worker(QUEUE_NAMES.notifications, notificationProcessor, workerDefaults),
    new Worker(QUEUE_NAMES.recurringTasks, recurringTasksProcessor, workerDefaults),
  ];

  // Log failures
  for (const worker of workers) {
    worker.on('failed', (job, err) => {
      console.error(`[${worker.name}] Job ${job?.id} failed:`, err.message);
    });
    worker.on('completed', (job) => {
      console.log(`[${worker.name}] Job ${job.id} completed`);
    });
  }

  await registerRepeatableJobs();

  console.log('🚀 Worker process started');

  // Graceful shutdown on SIGTERM (required by spec)
  async function shutdown(signal: string) {
    console.log(`\n${signal} received — shutting down workers gracefully...`);
    await Promise.all(workers.map((w) => w.close()));
    process.exit(0);
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Worker failed to start:', err);
  process.exit(1);
});
