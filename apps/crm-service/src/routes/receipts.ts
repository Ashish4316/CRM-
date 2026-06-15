import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { CommunicationEventRepository } from '../repositories/communication-event.repository';
import { CampaignStatsRepository } from '../repositories/campaign-stats.repository';
import pino from 'pino';

const router = Router();
const logger = pino();

const eventRepo = new CommunicationEventRepository(prisma);
const statsRepo = new CampaignStatsRepository(prisma);

/**
 * POST /api/receipts
 * Receives delivery, open, click, and failure events from providers.
 * Designed to be safely idempotent.
 */
router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // S-6: Authenticate incoming webhook
    const internalSecret = req.headers['x-internal-secret'];
    if (internalSecret !== process.env.INTERNAL_API_SECRET) {
      logger.warn('Unauthorized receipt webhook attempt');
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { communicationId, providerMessageId, status, timestamp } = req.body;

    if (!communicationId || !status) {
      res.status(400).json({ error: 'Missing communicationId or status' });
      return;
    }

    // P-3: Execute all database operations within a single interactive transaction
    await prisma.$transaction(async (tx) => {
      // 1. Fetch communication to get campaignId and customerId
      const communication = await tx.communication.findUnique({
        where: { id: communicationId },
      });

      if (!communication) {
        logger.warn({ communicationId }, 'Received webhook for unknown communication');
        throw new Error('NOT_FOUND');
      }

      // 2. Idempotency Check
      const existingEvent = await tx.communicationEvent.findFirst({
        where: { communicationId, eventType: status },
      });

      if (existingEvent) {
        logger.info({ communicationId, status }, 'Ignored duplicate webhook payload');
        throw new Error('DUPLICATE');
      }

      // 3. Update the communication status
      await tx.communication.update({
        where: { id: communicationId },
        data: { status },
      });

      // 4. Log the event
      await tx.communicationEvent.create({
        data: {
          communicationId,
          customerId: communication.customerId,
          eventType: status,
          timestamp: timestamp ? new Date(timestamp) : new Date(),
          metadata: null,
          rawPayload: req.body,
        }
      });

      // 5. Update Campaign Stats
      // Using an upsert inside the transaction for safety
      const incData = 
        status === 'DELIVERED' ? { deliveredCount: { increment: 1 } } :
        status === 'OPENED' ? { openCount: { increment: 1 } } :
        status === 'CLICKED' ? { clickCount: { increment: 1 } } :
        status === 'FAILED' ? { failedCount: { increment: 1 } } : {};

      if (Object.keys(incData).length > 0) {
        await tx.campaignStats.upsert({
          where: { campaignId: communication.campaignId },
          create: { 
            campaignId: communication.campaignId,
            deliveredCount: status === 'DELIVERED' ? 1 : 0,
            openCount: status === 'OPENED' ? 1 : 0,
            clickCount: status === 'CLICKED' ? 1 : 0,
            failedCount: status === 'FAILED' ? 1 : 0,
          },
          update: incData,
        });
      }
    });

    res.status(200).json({ status: 'processed' });
  } catch (error: any) {
    if (error.message === 'DUPLICATE') {
      res.status(200).json({ status: 'ignored_duplicate' });
      return;
    }
    if (error.message === 'NOT_FOUND') {
      res.status(404).json({ error: 'Communication not found' });
      return;
    }
    logger.error(error, 'Error processing receipt webhook');
    next(error);
  }
});

export default router;
