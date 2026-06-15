import { Router } from 'express';
import { MessageController } from '../controllers/message.controller';
import { CommunicationService } from '../services/communication.service';
import { CommunicationRepository } from '../repositories/communication.repository';
import { CommunicationEventRepository } from '../repositories/communication-event.repository';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Initialize service and controller
const communicationService = new CommunicationService(
  new CommunicationRepository(prisma),
  new CommunicationEventRepository(prisma)
);
const messageController = new MessageController(communicationService);

// GET / - Lists communications with optional campaign filter
router.get('/', asyncHandler(messageController.list.bind(messageController)));

// GET /:id - Retrieves a communication by ID
router.get('/:id', asyncHandler(messageController.getById.bind(messageController)));

// GET /:id/events - Retrieves the event timeline for a communication
router.get('/:id/events', asyncHandler(messageController.events.bind(messageController)));

// POST /campaigns/:campaignId/generate - Generates AI-powered message copy for a campaign
router.post('/campaigns/:campaignId/generate', asyncHandler(messageController.generate.bind(messageController)));

// POST /test - Sends a test message to a customer
router.post('/test', asyncHandler(messageController.test.bind(messageController)));

export default router;