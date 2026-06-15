/**
 * CRM Service Entry Point
 *
 * This Express.js application serves as the primary API for:
 * - Customer & Order ingestion
 * - Campaign orchestration
 * - AI-powered segmentation & message generation
 * - Analytics & reporting
 * - Webhook handling for provider callbacks
 *
 * It is a modular monolith with explicit service boundaries.
 * Heavy lifting (file processing, AI generation, campaign dispatch)
 * is offloaded to BullMQ workers.
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import dotenv from 'dotenv';
import authRouter from './routes/auth';
import customerRouter from './routes/customers';
import orderRouter from './routes/orders';
import segmentRouter from './routes/segments';
import campaignRouter from './routes/campaigns';
import messageRouter from './routes/messages';
import analyticsRouter from './routes/analytics';
import sendgridWebhookRouter from './routes/webhooks/sendgrid';
import twilioWebhookRouter from './routes/webhooks/twilio';
import receiptRouter from './routes/receipts';
import messageGenerateRouter from './routes/message-generate';
import copilotRouter from './routes/copilot';
import { Worker } from 'bullmq';
import { closeQueues } from './lib/queue';
import { closeRedis } from './lib/redis';
import { createIngestionWorker, closeIngestionWorker } from './workers/ingestion';
import { createDispatchWorker, closeDispatchWorker } from './workers/dispatch';
import { createAIGenerationWorker, closeAIGenerationWorker } from './workers/ai-generation';
import { createAggregateWorker, closeAggregateWorker } from './workers/aggregate';
import { createAnalyticsWorker, closeAnalyticsWorker } from './workers/analytics';
import { createReconciliationWorker, closeReconciliationWorker } from './workers/reconciliation';

dotenv.config();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

const app = express();
const PORT = process.env.API_PORT || 4000;

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  req.log = logger.child({ requestId: req.headers['x-request-id'] || crypto.randomUUID() });
  req.log.info({ method: req.method, path: req.path }, 'Incoming request');
  next();
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'crm-service', timestamp: new Date().toISOString() });
});

// Mount route modules
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/customers', customerRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/segments', segmentRouter);
app.use('/api/v1/campaigns', campaignRouter);
app.use('/api/v1/messages', messageRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/webhooks/sendgrid', sendgridWebhookRouter);
app.use('/webhooks/twilio', twilioWebhookRouter);

// Receipt callback processing (from channel-service)
app.use('/api/v1/receipts', receiptRouter);

// AI message generation
app.use('/api/v1/messages/generate', messageGenerateRouter);

// ── Flagship: AI Campaign Copilot ────────────────────────────────────────────
app.use('/api/v1/copilot', copilotRouter);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
      requestId: (res as any).locals?.requestId,
    },
  });
});

// Start workers and server
let workers: Worker[] = [];
let server: ReturnType<typeof app.listen> | undefined;

if (process.env.NODE_ENV !== 'test') {
  workers = [
    createIngestionWorker(),
    createDispatchWorker(),
    createAIGenerationWorker(),
    createAggregateWorker(),
    createAnalyticsWorker(),
    createReconciliationWorker(),
  ];
  logger.info({ count: workers.length }, 'BullMQ workers started');

  server = app.listen(PORT, () => {
    logger.info(`CRM Service listening on port ${PORT}`);
  });
}

// Graceful shutdown
async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Received shutdown signal, closing server...');

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }

  await Promise.all([
    closeIngestionWorker(workers[0]),
    closeDispatchWorker(workers[1]),
    closeAIGenerationWorker(workers[2]),
    closeAggregateWorker(workers[3]),
    closeAnalyticsWorker(workers[4]),
    closeReconciliationWorker(workers[5]),
  ]);
  logger.info('All workers closed');

  await closeQueues();
  logger.info('All queues closed');

  await closeRedis();
  logger.info('Redis connections closed');

  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { app, logger };
