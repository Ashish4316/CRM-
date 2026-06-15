/**
 * Middleware barrel export
 *
 * Re-exports all middleware for convenient imports:
 *   import { authenticate, validate, errorHandler } from '../middlewares';
 */

export { authenticate, requireRole } from './auth.middleware';
export { validate, validateQuery, validateParams } from './validation.middleware';
export {
  errorHandler,
  asyncHandler,
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  RateLimitError,
} from './error.middleware';
export { rateLimit, rateLimitMiddleware, apiKeyRateLimit, sessionRateLimit, closeRateLimitRedis } from './rate-limit.middleware';
export { requestLogger, responseTime, requestId, logger } from './logging.middleware';