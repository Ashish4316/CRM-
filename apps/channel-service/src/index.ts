import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import dotenv from 'dotenv';

dotenv.config();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

const app = express();
const PORT = process.env.CHANNEL_SERVICE_PORT || 4001;

app.use(helmet());
app.use(cors({ origin: false }));
app.use(express.json({ limit: '1mb' }));

app.use((req, _res, next) => {
  req.log = logger.child({ requestId: req.headers['x-request-id'] || crypto.randomUUID() });
  req.log.info({ method: req.method, path: req.path }, 'Channel Service request');
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'channel-service', timestamp: new Date().toISOString() });
});

/**
 * Utility to pause execution for a given number of milliseconds
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Asynchronously simulates the lifecycle of a message (DELIVERED, OPENED, CLICKED, or FAILED)
 * and fires webhooks back to the CRM service.
 */
async function simulateLifecycle(communicationId: string, providerMessageId: string) {
  const crmWebhookUrl = process.env.CRM_WEBHOOK_URL || 'http://localhost:4000/api/receipts';

  const sendEvent = async (status: string) => {
    try {
      await fetch(crmWebhookUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-internal-secret': process.env.INTERNAL_API_SECRET || '',
        },
        body: JSON.stringify({
          communicationId,
          providerMessageId,
          status,
          timestamp: new Date().toISOString(),
        }),
      });
      logger.info({ communicationId, status }, `Sent ${status} webhook to CRM`);
    } catch (error) {
      logger.error({ communicationId, status, error: (error as Error).message }, 'Failed to send webhook to CRM');
    }
  };

  // 1. Initial network delay before delivery attempt
  await sleep(Math.random() * 2000 + 1000); // 1-3 seconds

  // 10% chance of failing immediately
  if (Math.random() < 0.1) {
    await sendEvent('FAILED');
    return;
  }

  // 90% chance it gets DELIVERED
  await sendEvent('DELIVERED');

  // 2. Wait to see if user opens it
  await sleep(Math.random() * 5000 + 2000); // 2-7 seconds

  // 50% chance of being opened
  if (Math.random() < 0.5) {
    await sendEvent('OPENED');

    // 3. Wait to see if user clicks it
    await sleep(Math.random() * 3000 + 1000); // 1-4 seconds

    // 30% chance of being clicked (of those who opened)
    if (Math.random() < 0.3) {
      await sendEvent('CLICKED');
    }
  }
}

/**
 * POST /send
 * Simulates sending a message through a channel provider.
 */
app.post('/send', (req, res) => {
  req.log.info({ body: req.body }, 'Dispatch request received');

  // S-3: Authenticate internal calls
  const internalSecret = req.headers['x-internal-secret'];
  if (internalSecret !== process.env.INTERNAL_API_SECRET) {
    req.log.warn('Unauthorized channel dispatch attempt');
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  // Support both explicit "recipient" and the properties sent by the CRM worker
  const { message, channel, communicationId } = req.body;
  const recipient = req.body.recipient || req.body.recipientEmail || req.body.recipientPhone;

  if (!recipient || !message || !channel || !communicationId) {
    res.status(400).json({ error: 'Missing required fields: recipient, message, channel, communicationId' });
    return;
  }

  // Generate a mock provider message ID
  const providerMessageId = `mock-${channel.toLowerCase()}-${crypto.randomUUID()}`;

  // Immediately respond that it has been queued
  res.json({ status: 'QUEUED', providerMessageId });

  // Kick off the asynchronous lifecycle simulation
  simulateLifecycle(communicationId, providerMessageId).catch((err) =>
    logger.error({ err }, 'Lifecycle simulation crashed')
  );
});

// Alias for internal worker consumption if they still use this path
app.post('/internal/channel/send', (req, res) => {
  // Delegate to /send
  req.url = '/send';
  app.handle(req, res);
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  logger.info(`Channel Service listening on port ${PORT}`);
});

export { app, logger };
