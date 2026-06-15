import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';

const redisConnection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export type AggregateJobData = {
  customerId: string;
  triggerEvent: 'order' | 'refund';
};

export function createAggregateWorker(): Worker<'aggregate.recompute', AggregateJobData> {
  return new Worker<'aggregate.recompute', AggregateJobData>(
    'aggregate.recompute',
    async (job: Job<AggregateJobData>) => {
      // TODO: Implement aggregate recomputation
      throw new Error('Not implemented');
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );
}

export async function closeAggregateWorker(worker: Worker): Promise<void> {
  await worker.close();
}