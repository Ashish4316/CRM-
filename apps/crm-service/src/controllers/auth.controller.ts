import { Request, Response, NextFunction } from 'express';
import { IAuthService } from '../services/auth.service';

/**
 * Auth Controller
 *
 * Thin wrapper around AuthService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class AuthController {
  constructor(private readonly authService: IAuthService) {}

  /**
   * POST /magic-link
   * Sends a magic link to the provided email address.
   */
  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email } = req.body;
      await this.authService.sendMagicLink(email);
      res.status(201).json({ data: { message: 'Magic link sent' } });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /verify
   * Verifies a magic link token and returns access/refresh tokens.
   */
  verify = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { token } = req.body;
      const result = await this.authService.verifyMagicLink(token);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /refresh
   * Refreshes an access token using a valid refresh token.
   */
  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { refreshToken } = req.body;
      const result = await this.authService.refreshAccessToken(refreshToken);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api-keys
   * Creates a new API key for the account.
   */
  createApiKey = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, name, scopes } = req.body;
      const result = await this.authService.createApiKey(accountId, name, scopes);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api-keys/:id
   * Revokes an API key by its ID.
   */
  revokeApiKey = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.authService.revokeApiKey(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}