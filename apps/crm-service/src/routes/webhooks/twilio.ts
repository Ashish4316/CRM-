import { Router } from 'express';
import { WebhookController } from '../../controllers/webhook.controller';
import { asyncHandler } from '../../middlewares/error.middleware';

const router = Router();

// Initialize controller
const webhookController = new WebhookController();

// POST / - Handles incoming Twilio webhook events
router.post('/', asyncHandler(webhookController.twilio.bind(webhookController)));

export default router;