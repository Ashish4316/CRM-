# Workers

BullMQ worker processes that run as separate processes.

## Conventions

- Each worker file exports a single function: `createWorker()`.
- Workers are started by `src/index.ts` in development or as separate containers in production.
- Workers use the same Prisma client and Redis connection as the API.

## Worker Types

| Worker | Queue | Concurrency | Responsibility |
|---|---|---|---|
| `ingestion.ts` | `ingestion` | 5 | CSV/API/webhook → DB writes |
| `dispatch.ts` | `dispatch` | 10 | Per-message jobs → Channel Service |
| `aggregate.ts` | `aggregate.recompute` | 5 | LTV/OrderCount recomputation |
| `ai-generation.ts` | `ai.generation` | 2 | Gemini calls → message/segment |
| `analytics.ts` | `analytics.update` | 10 | CampaignStats incremental updates |
| `reconciliation.ts` | `reconciliation` | 1 | Periodic denormalized stat audits |
