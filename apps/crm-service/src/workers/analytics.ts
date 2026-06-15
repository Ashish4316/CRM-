import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';

const redisConnection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export type AnalyticsJobData = {
  campaignId: string;
  eventType: string;
  incrementValue: number;
};

export function createAnalyticsWorker(): Worker<'analytics.update', AnalyticsJobData> {
  return new Worker<'analytics.update', AnalyticsJobData>(
    'analytics.update',
    async (job: Job<AnalyticsJobData>) => {
      // TODO: Implement analytics update processor
      throw new Error('Not implemented');
    },
    {
      connection: redisConnection,
      concurrency: 10,
    }
  );
}

export async function closeAnalyticsWorker(worker: Worker): Promise<void> {
  await worker.close();
}