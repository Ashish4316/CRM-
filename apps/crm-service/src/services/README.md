# Services

Business logic layer for the CRM API.

## Conventions

- Each service encapsulates a bounded context: `IngestionService`, `CampaignService`, etc.
- Services are stateless and accept Prisma client as a constructor parameter.
- Services do not import Express. They are pure TypeScript classes.
- Services enqueue BullMQ jobs via a shared queue producer.

## Service Modules

| Service | Responsibility |
|---|---|
| `IngestionService` | CSV parsing, validation, dedup, DLQ management |
| `SegmentService` | Rule-based + AI-powered query generation |
| `CampaignService` | State machine, scheduling, dispatch fanout |
| `MessageService` | AI generation, template rendering, variant management |
| `AnalyticsService` | Denormalized stats, attribution, cohorts |
| `AuthService` | RBAC, session management, API key hashing |
| `CallbackService` | Webhook validation, canonicalization, event stream writes |
