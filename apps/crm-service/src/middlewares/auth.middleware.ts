/**
 * Authentication Middleware
 *
 * Handles JWT Bearer token and API key authentication.
 * Extracts accountId, userId, and role from valid auth credentials.
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import pino from 'pino';
import { UserRole, Session } from '@xeno/types';
import { AuthService } from '../services/auth.service';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    '[auth.middleware] JWT_SECRET environment variable is required. Set it before starting the server.'
  );
}

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Extend Express Request to include auth properties
declare global {
  namespace Express {
    interface Request {
      accountId?: string;
      userId?: string;
      role?: UserRole;
      apiKey?: string;
    }
  }
}

// Zod schema for JWT payload validation
const JWTPayloadSchema = z.object({
  userId: z.string(),
  accountId: z.string(),
  role: z.enum(['ADMIN', 'MARKETING', 'OPERATIONS']),
  session: z
    .object({
      expiresAt: z.string().or(z.number()),
    })
    .optional(),
});

type JWTPayload = z.infer<typeof JWTPayloadSchema>;

// Create singleton AuthService instance
const authService = new AuthService();

/**
 * Extract request ID from request for error responses
 */
function getRequestId(req: Request): string {
  return (req.headers['x-request-id'] as string) || (req as any).id || 'unknown';
}

/**
 * Authentication middleware
 *
 * Checks for JWT in Authorization: Bearer <token> header OR X-Api-Key header.
 * For JWT: verifies with jsonwebtoken, extracts session, attaches req.accountId, req.userId, req.role.
 * For API key: hashes key, lookup via AuthService.
 * Returns 401 with { error: { code: 'UNAUTHORIZED', message: 'Authentication required', requestId } }
 * if neither valid.
 */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const requestId = getRequestId(req);

  // Try JWT Bearer token first
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7); // Remove 'Bearer ' prefix

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const payload = JWTPayloadSchema.parse(decoded) as JWTPayload;

      // Check session expiration if present
      if (payload.session?.expiresAt) {
        const expiresAt = new Date(payload.session.expiresAt);
        if (expiresAt < new Date()) {
          res.status(401).json({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Session expired',
              requestId,
            },
          });
          return;
        }
      }

      // Attach auth info to request
      req.userId = payload.userId;
      req.accountId = payload.accountId;
      req.role = payload.role as UserRole;
      next();
      return;
    } catch (err) {
      if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.TokenExpiredError) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid or expired token',
            requestId,
          },
        });
        return;
      }
      // If Zod validation fails, fall through to try API key
    }
  }

  // Try X-Api-Key header
  const apiKey = req.headers['x-api-key'] as string | undefined;
  if (apiKey) {
    try {
      const result = await authService.verifyApiKey(apiKey);
      if (result) {
        // Attach API key auth info
        req.accountId = result.accountId;
        req.apiKey = apiKey;
        next();
        return;
      }
    } catch (err) {
      logger.warn({ err }, 'API key verification failed');
    }
  }

  // Neither JWT nor API key is valid
  res.status(401).json({
    error: {
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
      requestId,
    },
  });
}

/**
 * Role authorization middleware factory
 *
 * Creates middleware that checks req.role against allowed roles.
 * Returns 403 with code 'FORBIDDEN' if unauthorized.
 *
 * @param roles - Array of allowed UserRole values
 * @returns Express middleware
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = getRequestId(req);

    if (!req.role) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Role information not available',
          requestId,
        },
      });
      return;
    }

    if (!roles.includes(req.role)) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Required role: ${roles.join(' or ')}`,
          requestId,
        },
      });
      return;
    }

    next();
  };
}