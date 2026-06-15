/**
 * Callback Service Interface
 *
 * Encapsulates webhook processing operations: handling SendGrid and Twilio
 * webhooks, canonicalizing events, HMAC verification, and message ID resolution.
 */
export interface ICallbackService {
  handleSendGridWebhook(payload: unknown): Promise<void>;
  handleTwilioWebhook(payload: unknown): Promise<void>;
  canonicalizeEvent(rawPayload: unknown, provider: string): Promise<Record<string, unknown>>;
  verifyHmac(provider: string, payload: string, signature: string): Promise<boolean>;
  resolveMessageId(providerMessageId: string): Promise<string | null>;
}

export class CallbackService implements ICallbackService {
  async handleSendGridWebhook(_payload: unknown): Promise<void> {
    // TODO: Parse SendGrid event array, canonicalize, update communication status
    throw new Error('Not implemented');
  }

  async handleTwilioWebhook(_payload: unknown): Promise<void> {
    // TODO: Parse Twilio status callback, canonicalize, update communication status
    throw new Error('Not implemented');
  }

  async canonicalizeEvent(
    _rawPayload: unknown,
    _provider: string
  ): Promise<Record<string, unknown>> {
    // TODO: Normalize provider-specific event to internal schema
    throw new Error('Not implemented');
  }

  async verifyHmac(
    _provider: string,
    _payload: string,
    _signature: string
  ): Promise<boolean> {
    // TODO: Verify HMAC signature for SendGrid/Twilio webhook authenticity
    throw new Error('Not implemented');
  }

  async resolveMessageId(_providerMessageId: string): Promise<string | null> {
    // TODO: Look up internal communication ID from provider message ID
    throw new Error('Not implemented');
  }
}