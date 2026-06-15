/**
 * Rate Limiting Middleware
 *
 * Redis-backed rate limiting using express-rate-limit.
 * Different limits for API keys vs web sessions.
 */

import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redisRateLimitConnection as getRedisClient } from '../lib/redis';

/**
 * Extract request ID from request
 */
function getRequestId(req: Request): string {
  return (req.headers['x-request-id'] as string) || (req as any).id || 'unknown';
}

/**
 * Rate limit configuration for API keys
 * - 1000 requests per minute
 */
const apiKeyLimiter = rateLimit({
  windowMs: 60 * 1000, // 60 seconds
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args: string[]) => getRedisClient().call(...args) as Promise<number>,
  }),
  keyGenerator: (req: Request) => {
    // Use API key as rate limit key
    const apiKey = req.headers['x-api-key'] as string;
    return apiKey ? `ratelimit:apikey:${apiKey.slice(0, 8)}` : req.ip;
  },
  handler: (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
        requestId,
      },
    });
  },
  skip: (req: Request) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  },
});

/**
 * Rate limit configuration for web sessions
 * - 120 requests per minute
 */
const sessionLimiter = rateLimit({
  windowMs: 60 * 1000, // 60 seconds
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args: string[]) => getRedisClient().call(...args) as Promise<number>,
  }),
  keyGenerator: (req: Request) => {
    // Use userId for authenticated sessions, IP for anonymous
    const userId = (req as any).userId;
    return userId ? `ratelimit:user:${userId}` : `ratelimit:ip:${req.ip}`;
  },
  handler: (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
        requestId,
      },
    });
  },
  skip: (req: Request) => {
    return req.path === '/health';
  },
});

/**
 * Dynamic rate limiter
 *
 * Determines tier by checking req.apiKey vs req.userId.
 * Uses higher limit for API keys, lower limit for web sessions.
 *
 * @param req - Express request
 * @param res - Express response
 * @param next - Next function
 */
export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Check if authenticated via API key
  const apiKey = req.headers['x-api-key'] as string | undefined;

  if (apiKey) {
    // Apply API key rate limits (1000/min)
    apiKeyLimiter(req, res, next);
  } else if ((req as any).userId) {
    // Apply session rate limits (120/min)
    sessionLimiter(req, res, next);
  } else {
    // Anonymous users also get session limits
    sessionLimiter(req, res, next);
  }
}

/**
 * Alias for the rate limit middleware
 */
export { rateLimitMiddleware as rateLimit };

/**
 * Standalone API key rate limiter
 * Use when you specifically want API key rate limits only
 */
export { apiKeyLimiter as apiKeyRateLimit };

/**
 * Standalone session rate limiter
 * Use when you specifically want session rate limits only
 */
export { sessionLimiter as sessionRateLimit };

/**
 * Close Redis connection (call on shutdown)
 * Handled by lib/redis closeRedis() now.
 */
export async function closeRateLimitRedis(): Promise<void> {
  // no-op
}