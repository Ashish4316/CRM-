/**
 * Request Logging Middleware
 *
 * Attaches pino child logger with requestId to each request.
 * Logs request start and response completion.
 */

import { Request, Response, NextFunction } from 'express';
import pino from 'pino';

/**
 * Default pino logger instance
 * Used as fallback when request logger not available
 */
const defaultLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return crypto.randomUUID();
}

/**
 * Extract or generate request ID
 */
function getRequestId(req: Request): string {
  return (
    (req.headers['x-request-id'] as string) ||
    (req as any).id ||
    generateRequestId()
  );
}

/**
 * Request logging middleware
 *
 * - Attaches req.log (pino child with requestId)
 * - Logs request start
 * - Attaches res.locals.requestId for error handler access
 * - Logs response on finish
 *
 * @param req - Express request
 * @param res - Express response
 * @param next - Next function
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const requestId = getRequestId(req);
  const startTime = Date.now();

  // Store request ID in multiple places for accessibility
  (req as any).id = requestId;
  res.locals.requestId = requestId;

  // Create child logger with request context
  const log = defaultLogger.child({
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  // Attach logger to request
  (req as any).log = log;

  // Log incoming request
  log.info({ query: req.query, headers: sanitizeHeaders(req.headers) }, 'Incoming request');

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;

    log.info(
      {
        statusCode: res.statusCode,
        duration,
        contentLength: res.get('content-length'),
      },
      'Request completed'
    );
  });

  // Log errors
  res.on('error', (err: Error) => {
    log.error({ err, duration: Date.now() - startTime }, 'Request error');
  });

  next();
}

/**
 * Sanitize headers to remove sensitive values
 */
function sanitizeHeaders(headers: Record<string, any>): Record<string, any> {
  const sensitiveHeaders = [
    'authorization',
    'cookie',
    'x-api-key',
    'x-auth-token',
    'proxy-authorization',
  ];

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (sensitiveHeaders.includes(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Response time middleware
 *
 * Adds X-Response-Time header to responses
 */
export function responseTime(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    res.setHeader('X-Response-Time', `${duration}ms`);
  });

  next();
}

/**
 * Request ID middleware
 *
 * Ensures request ID is always present and sets response header
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  const requestId = getRequestId(req);

  // Set on request and response
  (req as any).id = requestId;
  res.locals.requestId = requestId;

  // Set response header
  res.setHeader('X-Request-ID', requestId);

  next();
}

/**
 * Default logger export for direct use
 */
export { defaultLogger as logger };