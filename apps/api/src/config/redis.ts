import IORedis from 'ioredis';
import { env } from './env';

/** IORedis options — adds TLS automatically when the URL uses rediss:// (e.g. Upstash) */
function buildOptions(extra: Record<string, unknown> = {}) {
  const tls = env.REDIS_URL.startsWith('rediss://');
  return {
    ...(tls ? { tls: { rejectUnauthorized: false } } : {}),
    ...extra,
  };
}

/**
 * Shared Redis connection for BullMQ queues.
 * BullMQ requires maxRetriesPerRequest: null.
 */
export const redisConnection = new IORedis(
  env.REDIS_URL,
  buildOptions({ maxRetriesPerRequest: null, enableReadyCheck: false }),
);

redisConnection.on('connect', () => console.log('✅ Redis connected'));
redisConnection.on('error', (err) => console.error('Redis error:', err));

/**
 * Separate client for general key/value operations (e.g. Telegram codes, caching).
 */
export const redisClient = new IORedis(
  env.REDIS_URL,
  buildOptions({ maxRetriesPerRequest: 3 }),
);

redisClient.on('error', (err) => console.error('Redis client error:', err));
