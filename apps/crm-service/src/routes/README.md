# Routes

Express route modules for the CRM API.

## Conventions

- Each resource has its own router file: `resource.ts`
- Routers are mounted in `src/index.ts` at `/api/v1/:resource`
- All routes are prefixed with `/api/v1`
- Zod schemas live in `src/validators/` alongside their route

## Route Modules

| File | Path | Description |
|---|---|---|
| `auth.ts` | `/api/v1/auth` | Magic links, JWT refresh, API keys |
| `customers.ts` | `/api/v1/customers` | CRUD, bulk import, dedup |
| `orders.ts` | `/api/v1/orders` | Ingestion, aggregate recompute triggers |
| `segments.ts` | `/api/v1/segments` | Segment CRUD, AI generation |
| `campaigns.ts` | `/api/v1/campaigns` | CRUD, launch/pause/resume, scheduling |
| `messages.ts` | `/api/v1/messages` | Template generation, test sends |
| `analytics.ts` | `/api/v1/analytics` | Aggregates, dashboard queries, health |
| `webhooks/sendgrid.ts` | `/webhooks/sendgrid` | SendGrid event webhooks |
| `webhooks/twilio.ts` | `/webhooks/twilio` | Twilio status callbacks |
