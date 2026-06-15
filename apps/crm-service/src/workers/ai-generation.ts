import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { AIGenerationJobPayload } from '@xeno/types';

const redisConnection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export function createAIGenerationWorker(): Worker<'ai.generation', AIGenerationJobPayload> {
  return new Worker<'ai.generation', AIGenerationJobPayload>(
    'ai.generation',
    async (job: Job<AIGenerationJobPayload>) => {
      // TODO: Implement AI generation processor
      throw new Error('Not implemented');
    },
    {
      connection: redisConnection,
      concurrency: 2,
    }
  );
}

export async function closeAIGenerationWorker(worker: Worker): Promise<void> {
  await worker.close();
}