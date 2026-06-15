import { z } from 'zod';
import { SUPPORTED_CHANNELS, SUPPORTED_TONES } from './message-generate.validator';

// ─── Request schema ───────────────────────────────────────────────────────────

export const copilotRequestSchema = z.object({
  request: z
    .string()
    .min(10, 'Request must be at least 10 characters')
    .max(1000, 'Request must be 1000 characters or fewer')
    .trim(),
  accountId: z.string().uuid('accountId must be a valid UUID'),
});

export type CopilotRequest = z.infer<typeof copilotRequestSchema>;

// ─── Stage 1 output: Intent parsing ─────────────────────────────────────────

const AIFilterFieldSchema = z.object({
  operator: z.enum(['>', '<', '>=', '<=', '=']),
  value: z.number(),
});

export const CopilotIntentSchema = z.object({
  audienceRules: z.object({
    city: z.union([z.string(), z.array(z.string())]).optional(),
    totalSpend: AIFilterFieldSchema.optional(),
    orderCount: AIFilterFieldSchema.optional(),
    lastOrderDays: AIFilterFieldSchema.optional(),
  }),
  channel: z.enum(SUPPORTED_CHANNELS),
  goal: z.string().min(1),
  tone: z.enum(SUPPORTED_TONES),
  audienceSummary: z.string().min(1),
});

export type CopilotIntent = z.infer<typeof CopilotIntentSchema>;

// ─── Stage 2 output: Preview per channel ────────────────────────────────────

const EmailPreviewSchema = z.object({
  subject: z.string(),
  preheader: z.string().optional(),
  body: z.string(),
  ctaText: z.string().optional(),
});

const TextPreviewSchema = z.object({
  body: z.string(),
});

const RCSPreviewSchema = z.object({
  title: z.string(),
  body: z.string(),
  cta: z.object({ label: z.string(), url: z.string() }).optional(),
});

export const PREVIEW_SCHEMAS: Record<string, z.ZodTypeAny> = {
  EMAIL: EmailPreviewSchema,
  SMS: TextPreviewSchema,
  WHATSAPP: TextPreviewSchema,
  RCS: RCSPreviewSchema,
};

// ─── Full structured response ────────────────────────────────────────────────

export type CopilotResponse = {
  // What the AI understood
  intent: {
    originalRequest: string;
    audienceSummary: string;
    goal: string;
    tone: string;
    channel: string;
  };

  // The generated audience segment
  audience: {
    rules: CopilotIntent['audienceRules'];
    estimatedCount: number;
    breakdown: {
      withEmail: number;
      withPhone: number;
    };
  };

  // Channel recommendation with reasoning
  channelRecommendation: {
    recommended: string;
    reason: string;
  };

  // The generated message preview
  preview: Record<string, unknown> & { channel: string };

  // Suggested next action
  suggestedCampaignName: string;
};
