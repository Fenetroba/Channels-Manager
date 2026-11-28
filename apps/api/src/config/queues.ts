import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '@channel-manager/shared';
import { redisConnection } from './redis';

const queueOptions = { connection: redisConnection };

export const reminderQueue = new Queue(QUEUE_NAMES.reminders, queueOptions);
export const dailyDigestQueue = new Queue(QUEUE_NAMES.dailyDigest, queueOptions);
export const inactivityCheckQueue = new Queue(QUEUE_NAMES.inactivityCheck, queueOptions);
export const analyticsSyncQueue = new Queue(QUEUE_NAMES.analyticsSync, queueOptions);
export const notificationsQueue = new Queue(QUEUE_NAMES.notifications, queueOptions);
export const recurringTasksQueue = new Queue(QUEUE_NAMES.recurringTasks, queueOptions);
