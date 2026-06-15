import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { IngestionJobPayload } from '@xeno/types';

const redisConnection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export function createIngestionWorker(): Worker {
  return new Worker<'ingestion', IngestionJobPayload>(
    'ingestion',
    async (job: Job<IngestionJobPayload>) => {
      // TODO: Implement ingestion processor
      throw new Error('Not implemented');
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );
}

export async function closeIngestionWorker(worker: Worker): Promise<void> {
  await worker.close();
}