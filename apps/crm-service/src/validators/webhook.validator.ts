import { z } from 'zod';

/**
 * SendGrid Event Webhook Payload Validator
 *
 * SendGrid sends an array of event objects. Each event has a subset
 * of fields depending on the event type.
 */
export const sendgridEventSchema = z.array(z.object({
  email: z.string().email(),
  timestamp: z.coerce.number(),
  event: z.enum(['delivered', 'open', 'click', 'bounce', 'dropped', 'deferred', 'processed', 'unsubscribe', 'group_unsubscribe']),
  sg_message_id: z.string(),
  reason: z.string().optional(),
  response: z.string().optional(),
  ip: z.string().optional(),
  useragent: z.string().optional(),
  url: z.string().optional(),
  category: z.array(z.string()).optional(),
  sg_event_id: z.string().optional(),
}));

export type SendgridEventInput = z.infer<typeof sendgridEventSchema>;

/**
 * Twilio Status Callback Payload Validator
 *
 * Twilio sends application/x-www-form-urlencoded data for status
 * callbacks and incoming SMS commands.
 */
export const twilioStatusSchema = z.object({
  MessageSid: z.string(),
  MessageStatus: z.enum(['accepted', 'queued', 'sending', 'sent', 'failed', 'delivered', 'undelivered', 'receiving', 'received']),
  To: z.string(),
  From: z.string(),
  ErrorCode: z.string().optional(),
});

export type TwilioStatusInput = z.infer<typeof twilioStatusSchema>;

/**
 * Twilio Incoming SMS Validator
 *
 * Handles STOP/START/HELP commands from recipients.
 */
export const twilioIncomingSmsSchema = z.object({
  From: z.string(),
  Body: z.string(),
  MessageSid: z.string(),
  AccountSid: z.string(),
});

export type TwilioIncomingSmsInput = z.infer<typeof twilioIncomingSmsSchema>;

/**
 * HMAC Signature Header Validator
 *
 * Both SendGrid and Twilio sign webhook payloads. The signature
 * must be verified before processing.
 */
export const webhookSignatureSchema = z.object({
  signature: z.string().min(1),
  timestamp: z.coerce.number().optional(),
});

export type WebhookSignatureInput = z.infer<typeof webhookSignatureSchema>;
