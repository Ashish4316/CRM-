# Adapters

Provider adapter pattern for the Channel Service.

## Conventions

- Each provider implements the `ChannelAdapter` interface.
- Adapters are instantiated based on the `provider` field in the dispatch request.
- Adapters handle provider-specific SDK initialization, rate limiting, and error mapping.

## Interface

```typescript
interface ChannelAdapter {
  name: string;
  send(message: DispatchPayload): Promise<DeliveryReceipt>;
  checkRateLimit(): Promise<boolean>;
  parseWebhook(payload: unknown): ProviderEvent[];
}
```

## Adapters

| Adapter | Provider | Channels | Status |
|---|---|---|---|
| `SendGridAdapter` | SendGrid | Email | MVP |
| `TwilioAdapter` | Twilio | SMS | MVP |
| `MessageBirdAdapter` | MessageBird | SMS, WhatsApp | Future |
| `SesAdapter` | AWS SES | Email | Fallback |
