import Redis from 'ioredis';

/**
 * Shared Redis Singleton
 *
 * SC-2: Previously every module (queue.ts, dispatch worker, rate-limit middleware)
 * created its own `new Redis(...)` instance, wasting connection slots.
 * All modules should import from this file to share one connection.
 *
 * BullMQ requires maxRetriesPerRequest: null and enableReadyCheck: false.
 */
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisConnection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: true,
});

redisConnection.on('error', (err) => {
  // Use console as pino may not be initialized yet at import time
  console.error('[redis] Connection error:', err.message);
});

/**
 * Separate connection for the rate limiter. It uses standard request/response
 * semantics, so maxRetriesPerRequest must NOT be null.
 */
export const redisRateLimitConnection = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

redisRateLimitConnection.on('error', (err) => {
  console.error('[redis:rate-limit] Connection error:', err.message);
});

/**
 * Close all Redis connections gracefully on shutdown
 */
export async function closeRedis(): Promise<void> {
  await Promise.all([
    redisConnection.quit(),
    redisRateLimitConnection.quit(),
  ]);
}
