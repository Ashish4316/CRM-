import { z } from 'zod';

export const generateCopySchema = z.object({
  variant: z.enum(['A', 'B', 'C']).default('A'),
});

export type GenerateCopyInput = z.infer<typeof generateCopySchema>;

export const sendTestMessageSchema = z.object({
  customerId: z.string().uuid(),
  channel: z.enum(['EMAIL', 'SMS']),
  subject: z.string().max(80).optional(),
  body: z.string().min(1),
});

export type SendTestMessageInput = z.infer<typeof sendTestMessageSchema>;

export const listCommunicationsSchema = z.object({
  campaignId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  status: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
});

export type ListCommunicationsInput = z.infer<typeof listCommunicationsSchema>;

export const messageEventSchema = z.object({
  eventType: z.enum(['QUEUED', 'SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'FAILED']),
  timestamp: z.coerce.date().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type MessageEventInput = z.infer<typeof messageEventSchema>;
