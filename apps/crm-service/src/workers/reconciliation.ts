import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';

const redisConnection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export type ReconciliationJobData = {
  campaignId: string;
  startDate: Date;
  endDate: Date;
};

export function createReconciliationWorker(): Worker<'reconciliation', ReconciliationJobData> {
  return new Worker<'reconciliation', ReconciliationJobData>(
    'reconciliation',
    async (job: Job<ReconciliationJobData>) => {
      // TODO: Implement reconciliation processor
      throw new Error('Not implemented');
    },
    {
      connection: redisConnection,
      concurrency: 1,
    }
  );
}

export async function closeReconciliationWorker(worker: Worker): Promise<void> {
  await worker.close();
}