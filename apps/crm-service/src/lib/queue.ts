import { Queue } from 'bullmq';
import { redisConnection } from './redis';

// Re-export for consumers that need the raw connection (e.g. workers)
export { redisConnection } from './redis';

/**
 * Ingestion Queue
 * Handles bulk customer and order ingestion processing
 */
export const ingestionQueue = new Queue('ingestion', {
  connection: redisConnection,
});

/**
 * Dispatch Queue
 * Handles campaign message dispatch to email/SMS providers
 */
export const dispatchQueue = new Queue('dispatch', {
  connection: redisConnection,
});

/**
 * AI Generation Queue
 * Handles AI-powered segment generation and message copy creation
 */
export const aiGenerationQueue = new Queue('ai.generation', {
  connection: redisConnection,
});

/**
 * Aggregate Recompute Queue
 * Handles recomputation of aggregated analytics data
 */
export const aggregateRecomputeQueue = new Queue('aggregate.recompute', {
  connection: redisConnection,
});

/**
 * Analytics Update Queue
 * Handles real-time analytics event processing and KPI updates
 */
export const analyticsUpdateQueue = new Queue('analytics.update', {
  connection: redisConnection,
});

/**
 * Reconciliation Queue
 * Handles data reconciliation between external systems and internal records
 */
export const reconciliationQueue = new Queue('reconciliation', {
  connection: redisConnection,
});

/**
 * Closes all queue connections gracefully
 * Should be called during application shutdown
 */
export async function closeQueues(): Promise<void> {
  await Promise.all([
    ingestionQueue.close(),
    dispatchQueue.close(),
    aiGenerationQueue.close(),
    aggregateRecomputeQueue.close(),
    analyticsUpdateQueue.close(),
    reconciliationQueue.close(),
  ]);
}