import IORedis from 'ioredis';
import { env } from './env';

/** Adds TLS automatically when the URL uses rediss:// (e.g. Upstash) */
function buildOptions(extra: Record<string, unknown> = {}) {
  const tls = env.REDIS_URL.startsWith('rediss://');
  return {
    ...(tls ? { tls: { rejectUnauthorized: false } } : {}),
    ...extra,
  };
}

/** BullMQ requires maxRetriesPerRequest: null */
export const redisConnection = new IORedis(
  env.REDIS_URL,
  buildOptions({ maxRetriesPerRequest: null, enableReadyCheck: false }),
);

redisConnection.on('connect', () => console.log('✅ Worker Redis connected'));
redisConnection.on('error', (err) => console.error('Worker Redis error:', err));
