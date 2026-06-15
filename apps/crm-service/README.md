# @xeno/crm-service

Express.js API for the Xeno CRM — campaigns, customers, orders, analytics.

## Tech Stack

- **Framework:** Express.js 4.x
- **Database:** PostgreSQL 16 + Prisma 5.x
- **Queue:** BullMQ 5.x + Redis 7
- **Validation:** Zod
- **Logging:** Pino
- **Auth:** bcryptjs + jsonwebtoken

## Development

```bash
# From the monorepo root
pnpm dev

# Scoped to this app
pnpm --filter @xeno/crm-service dev
```

## Database

```bash
# Generate Prisma client
pnpm --filter @xeno/crm-service db:generate

# Run migrations
pnpm --filter @xeno/crm-service db:migrate

# Launch Prisma Studio
pnpm --filter @xeno/crm-service db:studio
```

## Environment

Copy `.env.example` to `.env` and fill in secrets:

- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis/BullMQ connection string
- `GEMINI_API_KEY` — Google AI API key

## Architecture

- **Modular monolith** with explicit service boundaries.
- Business logic lives in `src/services/`, not in route handlers.
- Heavy work is offloaded to BullMQ workers in `src/workers/`.
- The API layer (`src/routes/`) is thin: validate, delegate, respond.
