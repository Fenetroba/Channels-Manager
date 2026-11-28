import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '@channel-manager/shared';
import { redisConnection } from '../config/redis';

const opts = { connection: redisConnection };

export const reminderQueue = new Queue(QUEUE_NAMES.reminders, opts);
export const dailyDigestQueue = new Queue(QUEUE_NAMES.dailyDigest, opts);
export const inactivityCheckQueue = new Queue(QUEUE_NAMES.inactivityCheck, opts);
export const analyticsSyncQueue = new Queue(QUEUE_NAMES.analyticsSync, opts);
export const notificationsQueue = new Queue(QUEUE_NAMES.notifications, opts);
export const recurringTasksQueue = new Queue(QUEUE_NAMES.recurringTasks, opts);
