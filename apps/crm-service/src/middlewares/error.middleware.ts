/**
 * Error Handling Middleware
 *
 * Centralized error handling with structured error responses.
 * Logs errors and formats them consistently.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import pino from 'pino';

/**
 * Extract request ID from request or response locals
 */
function getRequestId(req: Request, res: Response): string {
  return (
    (req.headers['x-request-id'] as string) ||
    (req as any).id ||
    res.locals?.requestId ||
    'unknown'
  );
}

/**
 * Custom application error class with code and status
 */
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Not Found error
 */
export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super('NOT_FOUND', `${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

/**
 * Validation error with details
 */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public details?: Array<{ field: string; issue: string }>
  ) {
    super('VALIDATION_ERROR', message, 400);
    this.name = 'ValidationError';
  }
}

/**
 * Unauthorized error
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'UnauthorizedError';
  }
}

/**
 * Forbidden error
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super('FORBIDDEN', message, 403);
    this.name = 'ForbiddenError';
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends AppError {
  constructor(retryAfter?: number) {
    super('RATE_LIMITED', 'Too many requests', 429);
    this.name = 'RateLimitError';
    if (retryAfter) {
      this.retryAfter = retryAfter;
    }
  }
  retryAfter?: number;
}

/**
 * 4-arity Express error handler middleware
 *
 * Logs via req.log.error(err) or fallback pino logger.
 * Formats response as { error: { code, message, requestId } }.
 * Handles ZodError -> VALIDATION_ERROR.
 * Handles 404 -> NOT_FOUND.
 * Default everything else to INTERNAL_ERROR.
 *
 * @param err - Error object
 * @param req - Express request
 * @param res - Express response
 * @param _next - Next function (unused in error handlers)
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = getRequestId(req, res);

  // Try to use request logger, fall back to default logger
  const logger: pino.Logger = (req as any).log || pino();

  // Handle AppError instances
  if (err instanceof AppError) {
    if (err.statusCode === 500) {
      logger.error({ err, requestId }, 'Application error');
    } else {
      logger.warn({ err, requestId }, 'Client error');
    }

    const response: any = {
      error: {
        code: err.code,
        message: err.message,
        requestId,
      },
    };

    // Add validation details if present
    if (err instanceof ValidationError && err.details) {
      response.error.details = err.details;
    }

    // Set Retry-After header for rate limit errors
    if (err instanceof RateLimitError && err.retryAfter) {
      res.setHeader('Retry-After', err.retryAfter);
    }

    res.status(err.statusCode).json(response);
    return;
  }

  // Handle ZodError -> VALIDATION_ERROR
  if (err instanceof ZodError) {
    logger.warn({ err, requestId }, 'Validation error');

    const details = err.errors.map((issue) => ({
      field: issue.path.join('.'),
      issue: issue.message,
    }));

    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request body',
        details,
        requestId,
      },
    });
    return;
  }

  // Handle 404 for undefined routes (check if response already sent)
  if (res.statusCode === 404 && !res.writableEnded) {
    logger.warn({ err, requestId }, 'Not found');

    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found',
        requestId,
      },
    });
    return;
  }

  // Default to INTERNAL_ERROR for everything else
  const isProduction = process.env.NODE_ENV === 'production';
  logger.error({ err, requestId }, 'Internal server error');

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: isProduction ? 'Internal server error' : err.message,
      requestId,
    },
  });
}

/**
 * Async handler wrapper to catch promise rejections
 *
 * Wraps async route handlers to pass errors to error middleware
 *
 * @param fn - Async request handler
 * @returns Express middleware with error catching
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}