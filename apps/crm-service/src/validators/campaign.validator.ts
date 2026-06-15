import { z } from 'zod';

export const CAMPAIGN_STATUSES = ['DRAFT', 'RUNNING', 'COMPLETED', 'PAUSED', 'CANCELLED'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const createCampaignSchema = z.object({
  accountId: z.string().uuid('accountId must be a valid UUID'),
  name: z.string().min(1, 'Name is required').max(200),
  segmentId: z.string().uuid('segmentId must be a valid UUID'),
  /** Accept either a single channel string OR an array for multi-channel */
  channel: z
    .union([z.enum(['EMAIL', 'SMS']), z.array(z.enum(['EMAIL', 'SMS'])).min(1)])
    .transform((v) => (Array.isArray(v) ? v : [v])),
  message: z.string().min(1, 'Message body is required').max(10_000),
  scheduledAt: z.coerce.date().optional(),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

export const updateCampaignSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  message: z.string().min(1).max(10_000).optional(),
  channel: z
    .union([z.enum(['EMAIL', 'SMS']), z.array(z.enum(['EMAIL', 'SMS'])).min(1)])
    .transform((v) => (Array.isArray(v) ? v : [v]))
    .optional(),
  scheduledAt: z.coerce.date().optional(),
});

export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;

export const launchCampaignSchema = z.object({});
export type LaunchCampaignInput = z.infer<typeof launchCampaignSchema>;
