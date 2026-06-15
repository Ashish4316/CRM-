# @xeno/channel-service

Channel Service for Xeno CRM — dispatches messages via SendGrid, Twilio, and future providers.

## Tech Stack

- **Framework:** Express.js 4.x
- **Provider SDKs:** @sendgrid/mail, twilio (installed on demand)
- **Rate Limiting:** Redis-backed token buckets
- **Shared packages:** `@xeno/types`, `@xeno/utils`

## Development

```bash
# From the monorepo root
pnpm dev

# Scoped to this app
pnpm --filter @xeno/channel-service dev
```

## Environment

Copy `.env.example` to `.env` and configure provider credentials:

- `SENDGRID_API_KEY` — SendGrid API key
- `TWILIO_AUTH_TOKEN` — Twilio Auth Token
- `TWILIO_ACCOUNT_SID` — Twilio Account SID
- `TWILIO_FROM_PHONE` — Verified Twilio phone number

## API

### Internal Only

```
POST /internal/channel/send
```

Consumed by CRM service Dispatch Workers. Not exposed to the frontend.

### Webhooks

```
POST /webhooks/sendgrid
POST /webhooks/twilio
```

Receives provider lifecycle events and forwards them to the CRM service.

## Architecture

- **Adapter pattern:** Each provider implements a common interface.
- **Rate limiting:** Per-provider Redis counters prevent quota exhaustion.
- **No database access:** The Channel Service does not connect to PostgreSQL.
- **Isolation:** Can be extracted to a standalone container without code changes.
