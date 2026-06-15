/**
 * Validation Middleware
 *
 * Uses Zod schemas to validate request bodies.
 * Returns structured validation error responses.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Extract request ID from request for error responses
 */
function getRequestId(req: Request): string {
  return (req.headers['x-request-id'] as string) || (req as any).id || 'unknown';
}

/**
 * Validation middleware factory
 *
 * Creates middleware that parses req.body against a Zod schema.
 * On validation failure, returns 400 with structured error details.
 * On success, attaches validated data to req.validatedBody.
 *
 * @param schema - Zod schema to validate against
 * @returns Express middleware
 */
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = getRequestId(req);

    try {
      const result = schema.parse(req.body);

      // Attach validated body to request for downstream use
      (req as any).validatedBody = result;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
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

      // Unexpected error - pass to error handler
      next(err);
    }
  };
}

/**
 * Validate with query parameters instead of body
 *
 * @param schema - Zod schema for query params
 * @returns Express middleware
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = getRequestId(req);

    try {
      const result = schema.parse(req.query);

      // Attach validated query to request
      (req as any).validatedQuery = result;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((issue) => ({
          field: issue.path.join('.'),
          issue: issue.message,
        }));

        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details,
            requestId,
          },
        });
        return;
      }

      next(err);
    }
  };
}

/**
 * Validate with URL params
 *
 * @param schema - Zod schema for params
 * @returns Express middleware
 */
export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = getRequestId(req);

    try {
      const result = schema.parse(req.params);

      // Attach validated params to request
      (req as any).validatedParams = result;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((issue) => ({
          field: issue.path.join('.'),
          issue: issue.message,
        }));

        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid URL parameters',
            details,
            requestId,
          },
        });
        return;
      }

      next(err);
    }
  };
}