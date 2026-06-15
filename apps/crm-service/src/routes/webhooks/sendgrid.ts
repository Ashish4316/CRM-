import { Router } from 'express';
import { WebhookController } from '../../controllers/webhook.controller';
import { asyncHandler } from '../../middlewares/error.middleware';

const router = Router();

// Initialize controller
const webhookController = new WebhookController();

// POST / - Handles incoming SendGrid webhook events
router.post('/', asyncHandler(webhookController.sendgrid.bind(webhookController)));

export default router;