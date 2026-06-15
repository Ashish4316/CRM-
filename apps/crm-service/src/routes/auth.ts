import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Initialize service and controller
const authService = new AuthService();
const authController = new AuthController(authService);

// POST /magic-link - Sends a magic link to the provided email address
router.post('/magic-link', asyncHandler(authController.login.bind(authController)));

// POST /verify - Verifies a magic link token and returns access/refresh tokens
router.post('/verify', asyncHandler(authController.verify.bind(authController)));

// POST /refresh - Refreshes an access token using a valid refresh token
router.post('/refresh', asyncHandler(authController.refresh.bind(authController)));

// POST /api-keys - Creates a new API key for the account
router.post('/api-keys', asyncHandler(authController.createApiKey.bind(authController)));

// DELETE /api-keys/:id - Revokes an API key by its ID
router.delete('/api-keys/:id', asyncHandler(authController.revokeApiKey.bind(authController)));

export default router;