import { z } from 'zod';

// ─── Supported channels ───────────────────────────────────────────────────────

export const SUPPORTED_CHANNELS = ['EMAIL', 'SMS', 'WHATSAPP', 'RCS'] as const;
export type MessageChannel = (typeof SUPPORTED_CHANNELS)[number];

// ─── Supported tones ──────────────────────────────────────────────────────────

export const SUPPORTED_TONES = [
  'professional',
  'friendly',
  'urgent',
  'playful',
  'luxurious',
] as const;
export type MessageTone = (typeof SUPPORTED_TONES)[number];

// ─── Request schema ───────────────────────────────────────────────────────────

export const generateMessageSchema = z.object({
  audience: z
    .string()
    .min(10, 'Audience description must be at least 10 characters')
    .max(500, 'Audience description must be 500 characters or fewer')
    .trim(),

  goal: z
    .string()
    .min(5, 'Campaign goal must be at least 5 characters')
    .max(300, 'Campaign goal must be 300 characters or fewer')
    .trim(),

  tone: z
    .enum(SUPPORTED_TONES, {
      errorMap: () => ({
        message: `Tone must be one of: ${SUPPORTED_TONES.join(', ')}`,
      }),
    })
    .default('friendly'),

  channel: z.enum(SUPPORTED_CHANNELS, {
    errorMap: () => ({
      message: `Channel must be one of: ${SUPPORTED_CHANNELS.join(', ')}`,
    }),
  }),
});

export type GenerateMessageInput = z.infer<typeof generateMessageSchema>;

// ─── Output schemas per channel (used to validate Gemini response) ───────────

const EmailOutputSchema = z.object({
  subject: z.string().min(1),
  body: z.string().min(1),
});

const TextOutputSchema = z.object({
  body: z.string().min(1),
});

const RCSOutputSchema = z.object({
  title: z.string().min(1).max(40),
  body: z.string().min(1),
  cta: z
    .object({
      label: z.string(),
      url: z.string().url(),
    })
    .optional(),
});

export const MESSAGE_OUTPUT_SCHEMAS: Record<MessageChannel, z.ZodTypeAny> = {
  EMAIL: EmailOutputSchema,
  SMS: TextOutputSchema,
  WHATSAPP: TextOutputSchema,
  RCS: RCSOutputSchema,
};

export type EmailOutput = z.infer<typeof EmailOutputSchema>;
export type TextOutput = z.infer<typeof TextOutputSchema>;
export type RCSOutput = z.infer<typeof RCSOutputSchema>;

export type GeneratedMessage =
  | (EmailOutput & { channel: 'EMAIL' })
  | (TextOutput & { channel: 'SMS' | 'WHATSAPP' })
  | (RCSOutput & { channel: 'RCS' });
