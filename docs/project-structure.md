# Xeno CRM — Project Structure

**Author:** Senior Staff Engineer, Platform Architecture  
**Date:** 2026-06-14  
**Status:** v1.0  
**Package Manager:** pnpm  
**Monorepo Tool:** Turbo

---

## Table of Contents

1. [Directory Tree](#directory-tree)
2. [App & Package Responsibilities](#app--package-responsibilities)
3. [Dependency Graph](#dependency-graph)
4. [Development Workflow](#development-workflow)
5. [Conventions & Rules](#conventions--rules)

---

## Directory Tree

```
.
├── apps/
│   ├── frontend/                 # Next.js 15 dashboard & marketing UI
│   │   ├── src/
│   │   │   ├── app/              # Next.js App Router (Server Components by default)
│   │   │   │   ├── layout.tsx    # Root layout with metadata
│   │   │   │   ├── page.tsx      # Landing / dashboard shell
│   │   │   │   └── globals.css   # Tailwind + CSS variables
│   │   │   ├── components/       # React components
│   │   │   │   ├── ui/           # Shared primitives (Button, Input, Card, Modal)
│   │   │   │   ├── features/     # Domain-specific (customers, campaigns, analytics)
│   │   │   │   └── layouts/      # Sidebar, TopBar, PageShell
│   │   │   ├── hooks/            # Custom React hooks (SSE, auth, toast)
│   │   │   └── lib/              # API client, utilities, constants
│   │   ├── package.json          # Next.js 15, React 19, Tailwind, workspace deps
│   │   ├── tsconfig.json         # Next.js App Router tsconfig with path aliases
│   │   ├── next.config.ts        # Standalone build, PPR, API rewrites
│   │   └── README.md
│   │
│   ├── crm-service/              # Express.js API — core business logic
│   │   ├── prisma/
│   │   │   └── schema.prisma     # Prisma 5.x data model
│   │   ├── src/
│   │   │   ├── index.ts          # Express entry point
│   │   │   ├── routes/           # Express route modules
│   │   │   ├── services/         # Business logic (stateless classes)
│   │   │   └── workers/          # BullMQ background workers
│   │   ├── .env.example          # Required environment variables
│   │   ├── package.json          # Express, Prisma, BullMQ, Zod, Pino
│   │   ├── tsconfig.json         # CommonJS, source maps, path aliases
│   │   └── README.md
│   │
│   └── channel-service/          # Express.js — message dispatch & provider adapters
│       ├── src/
│       │   ├── index.ts          # Express entry point
│       │   └── adapters/         # Provider adapters (SendGrid, Twilio)
│       ├── .env.example          # Provider credentials
│       ├── package.json          # Express, workspace deps
│       ├── tsconfig.json         # CommonJS, source maps, path aliases
│       └── README.md
│
├── packages/
│   ├── types/                    # Shared TypeScript type definitions
│   │   ├── src/
│   │   │   └── index.ts          # Domain models, API contracts, job payloads
│   │   ├── package.json          # CJS + ESM exports, tsup build
│   │   ├── tsconfig.json         # Composite, extends root
│   │   └── README.md
│   │
│   └── utils/                    # Shared utility functions
│       ├── src/
│       │   └── index.ts          # sha256, phone normalize, currency, retry, etc.
│       ├── package.json          # CJS + ESM exports, vitest, workspace:* dep on types
│       ├── tsconfig.json         # Composite, extends root
│       └── README.md
│
├── docs/
│   ├── PRD.md                    # Product Requirements Document
│   ├── architecture.md           # System Architecture
│   ├── database-design.md        # ER Diagram, Prisma docs, SQL DDL, queries
│   └── project-structure.md      # This file
│
├── prisma/
│   └── schema.prisma             # Prisma schema (shared reference)
│
├── package.json                  # Root workspace config, devDependencies, scripts
├── pnpm-workspace.yaml           # Workspace definitions (apps/*, packages/*)
├── turbo.json                    # Build pipeline, caching, task dependencies
├── tsconfig.json                 # Root TypeScript base config
├── .npmrc                        # pnpm settings (peer deps, workspace linking)
├── .gitignore                    # Node.js / pnpm / IDE ignore rules
└── README.md                     # (optional) Root README
```

---

## App & Package Responsibilities

### `apps/frontend` — Next.js 15 Dashboard

**Owner:** Product / Frontend Engineering  
**Runtime:** Node.js 20+ (via Next.js standalone build)

Responsibilities:
- Serve the marketing-facing dashboard at `3000`
- React Server Components for data-heavy pages (analytics, customer lists)
- Client Components for interactivity (forms, charts, real-time streams)
- API proxy in development (`/api/v1/*` → CRM service)
- Server Actions for form mutations (reduces API route boilerplate)
- SSE consumption for live campaign event streams

**Does NOT do:**
- Direct database access
- Business logic (campaign state machine, deduplication)
- Provider SDK integration

---

### `apps/crm-service` — Express.js Core API

**Owner:** Platform / Backend Engineering  
**Runtime:** Node.js 20+  
**Port:** `4000`

Responsibilities:
- Auth (magic links, JWT refresh, API keys, RBAC)
- Customer & Order ingestion (REST API, webhooks, CSV)
- Segment management (rule-based + AI-powered via Gemini)
- Campaign orchestration (state machine, scheduling, dispatch fanout)
- Message generation (AI copywriting, template rendering, A/B variants)
- Analytics (denormalized stats, revenue attribution, cohorts)
- Webhook ingress from SendGrid and Twilio (canonicalization + event stream)
- BullMQ job production (workers consume and execute)

**Does NOT do:**
- Send emails or SMS directly (delegates to Channel Service)
- Run Prisma migrations in production CI (handled by DBA / infra)

---

### `apps/channel-service` — Express.js Provider Gateway

**Owner:** Platform / Backend Engineering  
**Runtime:** Node.js 20+  
**Port:** `4001`

Responsibilities:
- Provider adapter abstraction (SendGrid, Twilio, future providers)
- Actual message dispatch (HTTP calls to provider APIs)
- Provider-specific retry logic and rate limit adaptation
- Opt-out compliance (unsubscribe link injection, STOP command handling)
- Receipt of provider webhooks and forwarding to CRM service

**Does NOT do:**
- Connect to PostgreSQL (no database access)
- Run campaign state machine
- Store customer data

**Isolation note:** The Channel Service is a bounded context with its own deployment config. It can be extracted to an independent container without code changes.

---

### `packages/types` — Shared Type Definitions

**Owner:** Platform Engineering  
**Consumers:** All apps and packages

Responsibilities:
- Domain models (`Customer`, `Order`, `Campaign`, `Communication`, `Segment`)
- API contract types (`ApiResponse`, `ApiError`, `PaginationMeta`)
- BullMQ job payloads (`IngestionJobPayload`, `DispatchJobPayload`, `AIGenerationJobPayload`)
- Channel service types (`DeliveryReceipt`, `EmailProviderConfig`, `SmsProviderConfig`)
- Auth types (`Session`, `UserRole`, `ApiKeyScope`)
- Analytics types (`CampaignStats`, `CampaignMetrics`)

**Rules:**
- Zero runtime dependencies.
- Zero side effects.
- Compiled to both CJS and ESM via `tsup`.
- Every type change triggers a rebuild of all downstream consumers.

---

### `packages/utils` — Shared Utility Functions

**Owner:** Platform Engineering  
**Consumers:** All apps and packages

Responsibilities:
- Cryptography (`sha256`, `sha256Sync`)
- Phone normalization (`normalizePhone` → E.164)
- Money formatting and comparison (`formatCurrency`, `moneyEquals`)
- Validation (`isValidEmail`, `isNonEmptyString`)
- API response helpers (`ok`, `err`)
- Retry logic (`exponentialBackoff` with jitter)
- Date/time utilities (`startOfDay`, `endOfDay`, `formatInTimezone`)
- String utilities (`truncate`, `randomToken`)

**Rules:**
- Only dependency: `@xeno/types` (workspace:*).
- Every function must have a unit test in `src/__tests__/`.
- Pure functions only — no side effects, no database, no network.

---

## Dependency Graph

```
                    ┌──────────────────┐
                    │  @xeno/types     │◄─────────────────────┐
                    └────────┬─────────┘                      │
                             │                                │
              ┌──────────────┼──────────────┐                 │
              │              │              │                 │
              ▼              ▼              ▼                 │
       ┌────────────┐ ┌───────────┐ ┌──────────────┐         │
       │@xeno/utils │ │ frontend  │ │crm-service   │         │
       └──────┬─────┘ └─────┬─────┘ └──────┬───────┘         │
              │             │              │                 │
              │             │              │                 │
              │             │              │                 │
              └─────────────┴──────────────┘                 │
                            │                                │
                            ▼                                │
                     ┌─────────────┐                         │
                     │channel-svc  │                         │
                     └─────────────┘                         │
                                                             │
                     External Providers                      │
                     ├─ SendGrid (email)                    │
                     ├─ Twilio (SMS)                        │
                     └─ Gemini (AI) ◄────────────────────────┘
```

### Internal Dependencies

| From | To | Via | Protocol |
|---|---|---|---|
| `frontend` | `crm-service` | HTTP REST / SSE | `workspace:*` (types + utils) |
| `crm-service` | `channel-service` | HTTP `POST /internal/channel/send` | `workspace:*` (types + utils) |
| `crm-service` | `@xeno/types` | Import | `workspace:*` |
| `crm-service` | `@xeno/utils` | Import | `workspace:*` |
| `channel-service` | `@xeno/types` | Import | `workspace:*` |
| `channel-service` | `@xeno/utils` | Import | `workspace:*` |
| `frontend` | `@xeno/types` | Import | `workspace:*` |
| `frontend` | `@xeno/utils` | Import | `workspace:*` |
| `@xeno/utils` | `@xeno/types` | Import | `workspace:*` |

### External Dependencies

| App / Package | External Service | Purpose |
|---|---|---|
| `crm-service` | PostgreSQL 16 | Primary database |
| `crm-service` | Redis 7 | BullMQ queues, sessions, cache |
| `crm-service` | Gemini API | AI segmentation & message generation |
| `channel-service` | SendGrid | Email dispatch |
| `channel-service` | Twilio | SMS dispatch |
| `channel-service` | Redis 7 | Rate limiting |

---

## Development Workflow

### Initial Setup

```bash
# 1. Clone the repository
git clone <repo-url> xeno-crm
cd xeno-crm

# 2. Install pnpm (if not already installed)
corepack enable
corepack prepare pnpm@9.0.0 --activate

# 3. Install all dependencies
pnpm install

# 4. Set up environment files
cp apps/crm-service/.env.example apps/crm-service/.env
cp apps/channel-service/.env.example apps/channel-service/.env
# Edit .env files with your secrets

# 5. Generate Prisma client
pnpm db:generate

# 6. Run database migrations
pnpm db:migrate

# 7. Start all apps in development mode
pnpm dev
```

### Running Individual Apps

```bash
# Frontend only
pnpm --filter @xeno/frontend dev

# CRM service only (with workers)
pnpm --filter @xeno/crm-service dev

# Channel service only
pnpm --filter @xeno/channel-service dev

# Shared packages in watch mode
pnpm --filter @xeno/types dev
pnpm --filter @xeno/utils dev
```

### Building

```bash
# Build all apps and packages
pnpm build

# Build a specific app
pnpm --filter @xeno/frontend build
pnpm --filter @xeno/crm-service build

# Clean all build artifacts
pnpm clean
```

### Adding a Dependency

```bash
# Add an external dependency to a specific app
pnpm --filter @xeno/frontend add lodash

# Add an external dependency to a package
pnpm --filter @xeno/utils add date-fns

# Add a shared package dependency to an app
pnpm --filter @xeno/crm-service add @xeno/types
# Note: pnpm automatically resolves workspace:* protocol
```

### Database Operations

```bash
# Generate Prisma client (after schema changes)
pnpm db:generate

# Run migrations in development
pnpm db:migrate

# Launch Prisma Studio
pnpm db:studio
```

### Linting & Formatting

```bash
# Lint all apps and packages
pnpm lint

# Format all files
pnpm format

# Check formatting without writing
pnpm format:check

# Type-check all packages
pnpm typecheck
```

---

## Conventions & Rules

### Package Naming

- Apps: `@xeno/<app-name>` (e.g., `@xeno/frontend`)
- Shared packages: `@xeno/<package-name>` (e.g., `@xeno/types`)
- Private only: all packages are `"private": true` except published packages (future)

### Import Rules

- Apps import from shared packages using the package name: `import { Customer } from '@xeno/types'`
- Apps import from their own source using path aliases: `import { apiClient } from '@/lib/api-client'`
- Shared packages must NOT import from apps.
- No relative imports across package boundaries.

### Build Rules

- Shared packages (`types`, `utils`) must be built before apps.
- Turbo handles build ordering via `dependsOn: ["^build"]`.
- Each package's `package.json` must declare `main`, `module`, and `types` fields.
- ESM + CJS dual-mode build is required for all shared packages.

### Environment Rules

- `.env` files are never committed (in `.gitignore`).
- `.env.example` files are committed with all required keys and placeholder values.
- Secrets are injected in production via the deployment platform (Kubernetes secrets, AWS Secrets Manager, etc.).
- `NODE_ENV` is set to `development` in `.env.example` and `production` in production.

### Testing Rules

- Unit tests are co-located with source files or in a `__tests__/` directory.
- Run tests via `pnpm test` or `pnpm --filter <package> test`.
- End-to-end tests live in `apps/frontend/e2e/` (Playwright) or `apps/crm-service/test/` (Supertest).
