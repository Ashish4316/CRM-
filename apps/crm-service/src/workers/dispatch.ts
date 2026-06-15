import { Worker, Job } from 'bullmq';
import pino from 'pino';
import { DispatchJobPayload } from '@xeno/types';
import { prisma } from '../lib/prisma';
import { redisConnection } from '../lib/redis';
import { CampaignStatsRepository } from '../repositories/campaign-stats.repository';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const statsRepo = new CampaignStatsRepository(prisma);

export function createDispatchWorker(): Worker<'dispatch', DispatchJobPayload> {
  const worker = new Worker<'dispatch', DispatchJobPayload>(
    'dispatch',
    async (job: Job<DispatchJobPayload>) => {
      const payload = job.data;
      
      try {
        // Send payload to channel-service
        const channelServiceUrl = process.env.CHANNEL_SERVICE_URL || 'http://localhost:4001';
        
        const response = await fetch(`${channelServiceUrl}/internal/channel/send`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-internal-secret': process.env.INTERNAL_API_SECRET || '',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Channel service rejected request: ${response.status} ${errorText}`);
        }

        const result = await response.json();
        
        // Update communication to SENT with providerMessageId
        await prisma.communication.update({
          where: { id: payload.communicationId },
          data: {
            status: 'SENT',
            providerMessageId: result.providerMessageId,
            sentAt: new Date(),
          },
        });

        // Increment campaign stats
        await statsRepo.incrementSent(payload.campaignId);
        
      } catch (error) {
        // Rethrow to trigger BullMQ retry
        logger.error({ jobId: job.id, communicationId: payload.communicationId, error }, 'Dispatch job failed');
        
        // If we are out of attempts, this becomes a Dead Letter
        if (job.attemptsMade >= (job.opts.attempts || 3) - 1) {
          await prisma.communication.update({
            where: { id: payload.communicationId },
            data: { status: 'FAILED' },
          });
          await statsRepo.incrementFailed(payload.campaignId);
        }
        
        throw error;
      }
    },
    {
      connection: redisConnection,
      concurrency: 10,
    }
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, error: err.message }, 'BullMQ job permanently failed');
  });

  return worker;
}

export async function closeDispatchWorker(worker: Worker): Promise<void> {
  await worker.close();
}