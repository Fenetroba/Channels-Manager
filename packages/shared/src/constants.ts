// Shared constants used across api, worker, and web

/** BullMQ queue names — single source of truth */
export const QUEUE_NAMES = {
  reminders: 'reminders',
  dailyDigest: 'daily-digest',
  inactivityCheck: 'inactivity-check',
  analyticsSync: 'analytics-sync',
  notifications: 'notifications',
  recurringTasks: 'recurring-tasks',
} as const;
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

/** JWT token expiries */
export const TOKEN_EXPIRY = {
  access: '15m',
  refresh: '30d',
} as const;

/** Pagination defaults */
export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 20,
  maxLimit: 100,
} as const;

/** Telegram one-time code TTL in seconds */
export const TELEGRAM_CODE_TTL_SECONDS = 600; // 10 minutes

/** Dashboard summary Redis cache TTL in seconds */
export const DASHBOARD_CACHE_TTL_SECONDS = 60;
