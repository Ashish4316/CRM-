# Xeno AI-Native Mini CRM — System Architecture

**Author:** Senior Staff Engineer, Platform Architecture  
**Date:** 2026-06-14  
**Status:** Draft v1.0  
**Companion Document:** [PRD.md](./PRD.md)

---

## Table of Contents

1. [High-Level Architecture Diagram](#high-level-architecture-diagram)
2. [Service Boundaries](#service-boundaries)
3. [Data Flow](#data-flow)
4. [Queue Architecture](#queue-architecture)
5. [Callback Architecture](#callback-architecture)
6. [Redis Usage](#redis-usage)
7. [Database Design Strategy](#database-design-strategy)
8. [Scalability Discussion](#scalability-discussion)
9. [Tradeoffs](#tradeoffs)

---

## High-Level Architecture Diagram

The CRM is a **modular monolith** with a clear service boundary between the Campaign Service and the Channel Service. At MVP, both run in the same deployable unit, but their internal APIs, data schemas, and deployment configurations are isolated so that extraction to independent services is a config change, not a refactor.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Next.js 15 App (Port 3000)                                          │   │
│  │  ├─ React Server Components (dashboard, analytics)                  │   │
│  │  ├─ Server Actions (form mutations, file uploads)                   │   │
│  │  └─ Client Components (real-time event streams, charts)             │   │
│  └──────────────────────────┬───────────────────────────────────────────┘   │
│                             │ HTTPS / REST / SSE                            │
└─────────────────────────────┼───────────────────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────────────────┐
│                          API / LOAD BALANCER                                 │
│  ┌──────────────────────────────────────────────────────────────────────┐    │
│  │  Nginx / AWS ALB / Traefik                                           │    │
│  │  ├─ TLS termination                                                  │    │
│  │  ├─ Rate limiting (per-IP shield)                                    │    │
│  │  └─ Static asset caching (Next.js pre-rendered pages)               │    │
│  └──────────────────────────┬───────────────────────────────────────────┘    │
└─────────────────────────────┼───────────────────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────────────────┐
│                        CAMPAIGN SERVICE (Monolith)                           │
│  Express.js 4.x — Port 4000                                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Route Layers                                                        │   │
│  │  ├─ Auth Router        (magic links, JWT refresh, API keys)         │   │
│  │  ├─ Customer Router    (CRUD, bulk import, dedup)                   │   │
│  │  ├─ Order Router       (ingestion, aggregate recompute triggers)    │   │
│  │  ├─ Audience Router    (segment CRUD, AI generation)                │   │
│  │  ├─ Campaign Router    (CRUD, launch/pause/resume, scheduling)      │   │
│  │  ├─ Message Router     (template generation, test sends)            │   │
│  │  ├─ Analytics Router   (aggregates, dashboard queries, health)      │   │
│  │  └─ Webhook Router     (SendGrid, Twilio ingress — hands off to    │   │
│  │                        Callback Handler with 200-in-3s rule)        │   │
│  └──────────────────────────┬───────────────────────────────────────────┘   │
│                             │                                                │
│  ┌──────────────────────────┼───────────────────────────────────────────┐   │
│  │  Service / Domain Layer  │ (Business Logic)                            │   │
│  │  ├─ IngestionService     │ (CSV parsing, validation, dedup, DLQ)       │   │
│  │  ├─ SegmentService       │ (rule-based + AI-powered query generation)   │   │
│  │  ├─ CampaignService      │ (state machine, scheduling, dispatch fanout) │   │
│  │  ├─ MessageService       │ (AI generation, template rendering, variant mgmt) │ │
│  │  ├─ AnalyticsService     │ (denormalized stats, attribution, cohorts)  │   │
│  │  ├─ AuthService          │ (RBAC, session management, API key hashing) │   │
│  │  └─ CallbackService      │ (webhook validation, canonicalization,      │   │
│  │                          │  event stream append-only writes)           │   │
│  └──────────────────────────┴───────────────────────────────────────────┘   │
│                             │                                                │
│  ┌──────────────────────────┼───────────────────────────────────────────┐   │
│  │  Job Producers (BullMQ)  │ (Enqueue, do not execute here)              │   │
│  │  ├─ customer.ingest      │                                              │   │
│  │  ├─ order.ingest         │                                              │   │
│  │  ├─ customer.aggregate.recompute                                       │   │
│  │  ├─ campaign.dispatch    │                                              │   │
│  │  ├─ message.generate     │                                              │   │
│  │  ├─ segment.ai.generate  │                                              │   │
│  │  └─ analytics.aggregate.update                                         │   │
│  └──────────────────────────┴───────────────────────────────────────────┘   │
└─────────────────────────────┬───────────────────────────────────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                    │
┌────────▼──────────┐ ┌───────▼────────┐ ┌───────▼────────┐
│  PostgreSQL 16    │ │  Redis 7       │ │  Gemini API    │
│  (Primary DB)     │ │  (Queue +      │ │  (AI Provider) │
│                   │ │   Cache +      │ │                │
│  ├─ Account       │ │   Session +    │ └────────────────┘
│  ├─ Customer      │ │   Rate Limit)  │
│  ├─ Order         │ │                │
│  ├─ Audience      │ │  DB 0: Cache   │
│  ├─ Campaign      │ │  DB 1: Queues  │
│  ├─ Message       │ │  DB 2: Sessions│
│  ├─ MessageEvent  │ │                │
│  ├─ CampaignStats │ └────────────────┘
│  ├─ ChannelProvider│
│  └─ CustomerImportJob│
└───────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────────────────┐
│                    BACKGROUND WORKER POOL (BullMQ)                           │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Worker Processes (Node.js, same container or separate)              │   │
│  │  ├─ Ingestion Worker      (CSV/API/webhook → DB writes)            │   │
│  │  ├─ Dispatch Worker       (per-message jobs → Channel Service)     │   │
│  │  ├─ Aggregate Worker      (LTV/OrderCount recomputation)           │   │
│  │  ├─ AI Generation Worker  (Gemini calls → message/segment)         │   │
│  │  ├─ Analytics Worker      (CampaignStats incremental updates)      │   │
│  │  └─ Reconciliation Worker (periodic denormalized stat audits)      │   │
│  └──────────────────────────┬───────────────────────────────────────────┘   │
└─────────────────────────────┼───────────────────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────────────────┐
│                        CHANNEL SERVICE (Bounded Module)                      │
│  Internal-only. Not exposed to frontend directly.                            │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Adapters (Provider Abstraction)                                     │   │
│  │  ├─ SendGridEmailAdapter  (marketing + transactional email)          │   │
│  │  ├─ SesEmailAdapter       (fallback, cost-optimized)                 │   │
│  │  ├─ TwilioSmsAdapter      (SMS dispatch + STOP handling)             │   │
│  │  └─ MessageBirdAdapter    (future, already has interface seam)       │   │
│  └──────────────────────────┬───────────────────────────────────────────┘   │
│                             │                                                │
│  ┌──────────────────────────┼───────────────────────────────────────────┐   │
│  │  Internal API            │ POST /internal/channel/send               │   │
│  │                          │ { channel, to, body, subject, providerConfigId }│ │
│  └──────────────────────────┴───────────────────────────────────────────┘   │
└─────────────────────────────┬───────────────────────────────────────────────┘
                              │
                    ┌─────────┴──────────┐
                    │ External Providers  │
                    │ ├─ SendGrid (Email) │
                    │ └─ Twilio   (SMS)   │
                    └─────────────────────┘
```

### Layer Summary

| Layer | Component | Responsibility | Scaling Strategy |
|---|---|---|---|
| Client | Next.js 15 App | Dashboard UI, SSR, real-time streams | Horizontal (Vercel / CDN) |
| Gateway | Nginx / ALB | TLS, rate limiting, path routing | Managed / auto-scaling |
| Application | Campaign Service | Business logic, auth, job production | Horizontal (container replicas) |
| Background | BullMQ Workers | Async job execution | Horizontal (worker pod replicas) |
| Integration | Channel Service | Provider abstraction, retry logic | Horizontal (can be extracted) |
| Data | PostgreSQL 16 | Relational persistence | Vertical → Read replicas → Sharding |
| Cache / Queue | Redis 7 | Sessions, cache, queues, rate limits | Vertical → Redis Cluster |
| AI | Gemini API | NL-to-query, message generation | Managed (Google Cloud) |

---

## Service Boundaries

A "service boundary" in this document means a **bounded context** with clear ownership of data and behavior. We do not enforce physical separation at MVP (microservices), but every boundary has an explicit internal API contract so extraction is mechanical.

### Boundary 1: Campaign Service (Core Monolith)

**What it owns:**
- All domain entities: `Account`, `Customer`, `Order`, `Audience`, `Campaign`, `Message`, `MessageEvent`, `CampaignStats`, `CustomerImportJob`
- Business rules: deduplication logic, campaign state machine, revenue attribution logic, RBAC
- Job production: it decides *what* work needs to happen and enqueues it; it does not execute background work itself

**Public API:**
- REST endpoints (`/api/v1/*`) consumed by Next.js frontend and external API clients.
- Server-Sent Events (`/api/v1/campaigns/:id/events`) for real-time dashboards.

**Data Ownership:**
- Primary PostgreSQL schema (all tables except `ChannelProvider` if physically separated).
- Redis DB 0 (cache), DB 2 (sessions).

**Isolation Mechanism:**
- The Campaign Service does not import *provider-specific* SDKs (SendGrid, Twilio). It communicates with the Channel Service via an internal HTTP call with a shared TypeScript contract.

**Extraction Trigger:**
> Extract the Campaign Service only when a single deployable unit exceeds 2 GB container images or when a critical loop (campaign launch) requires independent CI/CD velocity from the Channel Service. Not before Series A.

### Boundary 2: Channel Service (Communication Bounded Context)

**What it owns:**
- Provider credentials and configuration (`ChannelProvider` table/policy)
- Message dispatch execution (the actual HTTP call to SendGrid/Twilio)
- Provider-specific retry logic, rate limit adaptation, and bounce/complaint handling
- Opt-out compliance (unsubscribe link injection, STOP command processing)

**Public API:**
- **Internal only:** `POST /internal/channel/send` — called by BullMQ Dispatch Workers.
- No frontend-facing routes. The frontend never speaks to the Channel Service directly.

**Data Ownership:**
- `ChannelProvider` configuration (can live in the same PostgreSQL instance or a separate DB).
- Delivery receipts stored as `MessageEvent` rows — but these are *written* by the Channel Service's callback handlers and *read* by the Campaign Service's Analytics module.

**Isolation Mechanism:**
- Adapter pattern: `EmailProvider` and `SmsProvider` interfaces with concrete implementations per provider.
- Provider SDKs are isolated to the Channel Service package. The Campaign Service has zero knowledge of SendGrid API shapes.

**Extraction Trigger:**
> Extract to a standalone container when we need independent scaling of dispatch workers (e.g., 50,000 messages/minute bursts) or when we add a dedicated SRE team for deliverability.

### Boundary 3: Next.js Frontend (Presentation Layer)

**What it owns:**
- UI components, routing, and state management.
- Server Actions that call Campaign Service REST APIs.
- Real-time event consumption via SSE.

**What it does NOT own:**
- Business logic (no campaign state machine in the frontend).
- Direct database access.
- Provider secrets.

**Boundary Rule:**
Next.js is a **thin client**. All business decisions happen in the Express API. Server Components fetch data; Client Components render interactive elements. No GraphQL layer — REST + SSE is sufficient and reduces caching complexity.

### Boundary 4: External Providers (SendGrid, Twilio, Gemini)

**What they own:**
- SendGrid owns email delivery infrastructure, IP reputation, and bounce classification.
- Twilio owns SMS routing, carrier relationships, and STOP command semantics.
- Gemini owns model inference, token limits, and pricing.

**Integration Contract:**
- Providers are replaceable. We code to adapter interfaces, not provider SDKs directly.
- Webhooks from providers land on the Campaign Service but are *handled* by the Callback Service module, which normalizes provider-specific events into our canonical `MessageEvent` schema.
- AI provider abstraction: `AiProvider` interface with `generateSegment(query)` and `generateMessages(context)` methods. Swapping Gemini → OpenAI is a one-file change.

### Boundary 5: Shared Infrastructure (PostgreSQL + Redis)

**What it owns:**
- PostgreSQL: durability, ACID transactions, relational constraints.
- Redis: ephemeral state, queues, pub/sub, TTL-based caching.

**Ownership Rule:**
Shared infrastructure is **not a service boundary** — it is a platform layer. No business logic lives here. The Campaign Service owns its schema; the Channel Service owns its config table. Redis keys are namespaced by function (`cache:`, `queue:`, `session:`, `ratelimit:`).

## Data Flow

The CRM processes data along four primary pipelines: **Ingestion**, **Segmentation & Generation**, **Dispatch & Tracking**, and **Analytics & Feedback**. Each pipeline is asynchronous where latency is acceptable, and synchronous only where the user is waiting.

### Pipeline 1: Ingestion Flow

This is a **write-heavy, fan-out** pipeline. Data arrives from multiple sources and must be normalized, deduplicated, and linked before it becomes actionable.

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  CSV Upload  │     │  API Push    │     │ Shopify Web  │     │ WooCommerce  │
│  (Frontend)  │     │  (Custom)    │     │  (Webhook)   │     │  (Webhook)   │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │                    │
       └────────────────────┴────────────────────┴────────────────────┘
                                          │
                              ┌───────────▼───────────┐
                              │  Express API          │
                              │  ├─ Validation (Zod)  │
                              │  ├─ Rate limiting     │
                              │  └─ Enqueue job       │
                              └───────────┬───────────┘
                                          │
                              ┌───────────▼───────────┐
                              │  BullMQ: ingestion    │
                              │  queue                │
                              └───────────┬───────────┘
                                          │
                              ┌───────────▼───────────┐
                              │  Ingestion Worker     │
                              │  ├─ Parse payload     │
                              │  ├─ Normalize (email  │
                              │  │  hash, phone E.164) │
                              │  ├─ Deduplicate       │
                              │  │  (email_hash /      │
                              │  │   phone_normalized) │
                              │  ├─ Prisma tx write   │
                              │  ├─ Enqueue aggregate │
                              │  │  recompute job      │
                              │  └─ Report progress   │
                              │     via SSE           │
                              └───────────────────────┘
```

**Critical path:**
1. Source delivers payload.
2. API validates and enqueues a BullMQ job within < 50 ms (user sees "Processing" immediately).
3. Ingestion Worker runs the heavy logic: parsing, normalization, dedup, DB write.
4. On success, an `aggregate.recompute` job is enqueued to update `Customer.totalLTV`.
5. Progress events stream back to the frontend via SSE.

**Why async?** A 50,000-row CSV would take 30–60 seconds to parse and write. Holding an HTTP connection open that long risks gateway timeouts and provides poor UX. Async ingestion with progress streaming gives the user immediate feedback and resilient retry behavior.

### Pipeline 2: Segmentation & Generation Flow

This is the **AI-native** pipeline. It bridges raw data into actionable marketing audiences and personalized messages.

```
┌──────────────────────┐     ┌──────────────────────┐
│  Auto-Segment Cron   │     │  User NL Query       │
│  (BullMQ cron job)   │     │  ("champions who      │
│                      │     │   bought in June")    │
└──────────┬───────────┘     └──────────┬───────────┘
           │                            │
           └────────────┬───────────────┘
                        │
            ┌───────────▼───────────┐
            │  Express API          │
            │  ├─ Assemble context  │
            │  │  (Prisma schema     │
            │  │   + user prompt)    │
            │  └─ Call Gemini API   │
            └───────────┬───────────┘
                        │
            ┌───────────▼───────────┐
            │  Gemini Response      │
            │  (JSON where clause)  │
            └───────────┬───────────┘
                        │
            ┌───────────▼───────────┐
            │  Validation Layer     │
            │  ├─ Zod schema check  │
            │  ├─ Field existence   │
            │  ├─ Complexity limit  │
            │  └─ SQL injection     │
            │     guard (no raw     │
            │     strings)          │
            └───────────┬───────────┘
                        │
           ┌────────────┴────────────┐
           │                         │
    ┌──────▼──────┐          ┌───────▼───────┐
    │  Valid      │          │  Invalid      │
    │  Execute    │          │  Fallback to  │
    │  Prisma     │          │  keyword      │
    │  query      │          │  search       │
    └──────┬──────┘          │  + log failure│
           │                 └───────────────┘
    ┌──────▼──────┐
    │  Cache count│
    │  in Redis   │
    │  (5 min TTL)│
    └──────┬──────┘
           │
    ┌──────▼──────┐
    │  Store in   │
    │  Audience   │
    │  table      │
    └─────────────┘
```

**Synchronous path:** User types a query → API calls Gemini → validates → executes → returns segment count and definition. The user waits for this (expected < 3 seconds).

**Asynchronous path:** Auto-segments run nightly via BullMQ cron. They do not block any user interaction. Results are surfaced in the dashboard the next morning.

### Pipeline 3: Dispatch & Tracking Flow

This is the **highest-throughput** pipeline. A single campaign can generate 50,000+ messages, each with its own lifecycle.

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Campaign       │     │  AI Generation  │     │  Template       │
│  Launch         │────▶│  Worker calls   │────▶│  Snapshot       │
│  (User action)  │     │  Gemini         │     │  (approved      │
│                 │     │  (3 variants)   │     │  variant)       │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                         │
                              ┌──────────────────────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Campaign Dispatcher  │
                  │  ├─ Fetch audience    │
                  │  ├─ For each member:  │
                  │  │  create per-msg   │
                  │  │  BullMQ job        │
                  │  └─ Total jobs =      │
                  │     audience size      │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  BullMQ: dispatch     │
                  │  queue                │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Dispatch Worker      │
                  │  ├─ Render template   │
                  │  │  (Handlebars vars) │
                  │  ├─ Call Channel Svc  │
                  │  │  /internal/channel  │
                  │  └─ Update Message    │
                  │     status → QUEUED   │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Channel Service      │
                  │  ├─ Select adapter    │
                  │  ├─ Rate limit check  │
                  │  ├─ Send to provider  │
                  │  └─ Return provider   │
                  │     message ID        │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  SendGrid / Twilio    │
                  │  (External dispatch)  │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Callback Webhook     │
                  │  (delivered, opened,  │
                  │   bounced, clicked)   │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Webhook Handler      │
                  │  ├─ HMAC verify       │
                  │  ├─ Parse raw payload │
                  │  ├─ Canonicalize to   │
                  │  │  MessageEvent      │
                  │  ├─ Append-only DB    │
                  │  │  write             │
                  │  └─ Enqueue analytics │
                  │     update job         │
                  └───────────────────────┘
```

**Why per-message BullMQ jobs?** Two reasons:
1. **Independent retry:** If SendGrid returns a 500 for message #42, only that job retries. The other 49,999 messages are unaffected.
2. **Independent tracking:** Each job has its own lifecycle in the BullMQ dashboard. Debugging a specific failed message is trivial.

The trade-off is Redis memory pressure: 50,000 job objects at ~500 bytes each = 25 MB. Redis handles this comfortably, but we monitor queue depth and enforce a max campaign size of 100,000 messages until we graduate to batched job groups.

### Pipeline 4: Analytics & Feedback Flow

This is a **read-optimized, eventually consistent** pipeline. Users look at dashboards; they do not need real-time aggregate accuracy to the millisecond.

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  MessageEvent   │     │  Analytics      │     │  CampaignStats  │
│  created via    │────▶│  Worker         │────▶│  (denormalized) │
│  webhook        │     │  ├─ Atomic      │     │  updated        │
│                 │     │  │  increment   │     │  incrementally  │
│                 │     │  ├─ Revenue     │     │                 │
│                 │     │  │  attribution │     │                 │
│                 │     │  └─ Cohort      │     │                 │
│                 │     │     flagging     │     │                 │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                         │
                              ┌──────────────────────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Dashboard Query      │
                  │  ├─ Read denormalized │
                  │  │  stats first       │
                  │  ├─ Fallback to       │
                  │  │  computed query    │
                  │  │  if stats stale    │
                  │  └─ Cache in Redis    │
                  │     (60s TTL)         │
                  └───────────┬───────────┘
                              │
                  ┌───────────▼───────────┐
                  │  Next.js Dashboard    │
                  └───────────────────────┘
```

**Eventual consistency window:** Aggregates are updated within 5 seconds of a webhook callback. For most marketing use cases, this is imperceptible. If a user opens an email and refreshes the dashboard in 2 seconds, they might not see the +1 yet. We consider this acceptable.

---

## Queue Architecture

BullMQ is the nervous system of the CRM. Every async operation passes through a queue. This section defines the queue topology, worker assignments, retry policies, and failure handling.

### Queue Topology

```
┌─────────────────────────────────────────────────────────────────────┐
│                        REDIS 7 (DB 1: Queues)                       │
│                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐     │
│  │ ingestion       │  │ dispatch        │  │ ai.generation   │     │
│  │ (high volume)   │  │ (high volume)   │  │ (medium volume) │     │
│  │                 │  │                 │  │                 │     │
│  │ priorities:     │  │ priorities: 1-3 │  │ priorities: 1-2 │     │
│  │ 1 = webhook     │  │ 1 = test sends  │  │ 1 = user request│     │
│  │ 2 = API         │  │ 2 = scheduled   │  │ 2 = auto-segment│     │
│  │ 3 = CSV         │  │ 3 = bulk        │  │                 │     │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘     │
│           │                    │                    │               │
│  ┌────────┴────────┐  ┌────────┴────────┐  ┌────────┴────────┐     │
│  │ aggregate.      │  │ analytics.      │  │ reconciliation  │     │
│  │ recompute       │  │ update          │  │ (low volume)    │     │
│  │ (medium vol)    │  │ (medium vol)    │  │                 │     │
│  │                 │  │                 │  │                 │     │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘     │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  DLQ (Dead Letter Queue) — BullMQ native per-queue DLQ      │   │
│  │  ├─ ingestion:dlq                                           │   │
│  │  ├─ dispatch:dlq                                            │   │
│  │  ├─ ai.generation:dlq                                       │   │
│  │  └─ All DLQs monitored via Grafana + alert if depth > 0     │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### Queue Definitions

| Queue | Purpose | Payload | Priority | Delay |
|---|---|---|---|---|
| `ingestion` | Process bulk customer/order imports | `{ importJobId, batchIndex, rows[] }` | 1–3 | None |
| `dispatch` | Send individual messages via Channel Service | `{ messageId, campaignId, channel, templateSnapshot }` | 1–3 | Configurable (scheduled campaigns) |
| `ai.generation` | Call Gemini for segments or copy | `{ generationType, context, accountId, campaignId? }` | 1–2 | None |
| `aggregate.recompute` | Recalculate customer LTV/order counts | `{ customerId, triggerEvent: 'order' \| 'refund' }` | 2 | 5s delay (debounce rapid events) |
| `analytics.update` | Increment denormalized campaign stats | `{ campaignId, eventType, incrementValue }` | 2 | None |
| `reconciliation` | Periodic audit of denormalized stats | `{ campaignId, startDate, endDate }` | 3 | Nightly (BullMQ cron) |

### Worker Topology

Workers are Node.js processes that call `worker.run()`. Each worker type is deployed as a separate container in production so they can be scaled independently.

| Worker | Queues Consumed | Concurrency | Scaling Trigger |
|---|---|---|---|
| Ingestion Worker | `ingestion` | 5 | CPU > 70% or queue depth > 1,000 |
| Dispatch Worker | `dispatch` | 10 | Channel provider rate limit headroom |
| AI Generation Worker | `ai.generation` | 2 | Gemini API quota (max 10 concurrent/account) |
| Aggregate Worker | `aggregate.recompute` | 5 | Queue depth > 500 |
| Analytics Worker | `analytics.update` | 10 | Queue depth > 1,000 |
| Reconciliation Worker | `reconciliation` | 1 | Nightly only; no horizontal scaling needed |

**Concurrency rationale:**
- **Dispatch Worker at 10:** This is high because most of its time is spent waiting for Channel Service / provider HTTP responses (I/O bound). Node.js handles 10 concurrent I/O waits efficiently on a single event loop.
- **AI Generation Worker at 2:** Gemini API calls are CPU-bound on response parsing and expensive in quota. Low concurrency prevents account-level rate limit exhaustion.
- **Ingestion Worker at 5:** DB writes are CPU+IO bound. Too high concurrency causes Prisma connection pool exhaustion.

### Retry Policy

| Queue | Strategy | Max Retries | Backoff | DLQ After |
|---|---|---|---|---|
| `ingestion` | Exponential + jitter | 5 | 2^n × 1s (max 30s) | 5th failure |
| `dispatch` | Exponential + jitter | 3 | 2^n × 5s (max 60s) | 3rd failure |
| `ai.generation` | Fixed | 2 | 10s | 2nd failure |
| `aggregate.recompute` | Exponential | 5 | 2^n × 1s | 5th failure |
| `analytics.update` | Exponential | 3 | 2^n × 1s | 3rd failure |
| `reconciliation` | Exponential | 3 | 60s fixed | 3rd failure |

**No retry for:**
- 4xx errors from provider APIs (permanent failure → immediate DLQ).
- Zod validation failures (data corruption → immediate DLQ).
- Gemini output validation failures (fallback triggered, job marked complete; no retry on the LLM call itself).

### Dead Letter Queue (DLQ) Handling

BullMQ creates a per-queue DLQ automatically. Our DLQ policy:

1. **Alerting:** Any DLQ depth > 0 triggers a PagerDuty alert (not just a Slack notification). This is because a DLQ entry represents a user-visible failure: a message not sent, a customer not imported, a campaign stalled.
2. **Inspection:** Each DLQ entry stores the full original job payload, error stack trace, and failure timestamp. We expose `GET /api/v1/admin/queues/:name/dlq` for admin inspection.
3. **Replay:** The admin API supports `POST /api/v1/admin/queues/:name/dlq/replay` which re-enqueues all DLQ jobs with a `replayed: true` flag. This is useful after fixing a provider config or dependency outage.
4. **Retention:** DLQ entries are retained for 30 days, then purged via a nightly cron job to prevent Redis memory bloat.
5. **Poison Messages:** If a job fails 3 times after replay, it is permanently dropped and a manual incident ticket is created. We do not infinitely replay poison messages.

### Scheduled / Delayed Jobs

BullMQ supports delayed jobs natively via Redis sorted sets. We use this for:
- **Campaign scheduling:** A campaign set for 9:00 AM EST produces delayed dispatch jobs that atomically move to the active queue at the scheduled time.
- **Aggregate debouncing:** When a customer places 3 orders in rapid succession, we enqueue `aggregate.recompute` with a 5-second delay. If another order arrives within 5 seconds, we replace the delayed job rather than enqueueing a duplicate. This reduces redundant DB writes by ~80% during flash sales.

### Rate Limiting Architecture

Rate limits are enforced at two levels:

1. **Channel Provider Rate Limits:** The Channel Service tracks per-provider request counts in Redis (`ratelimit:sendgrid:2026-06-14T10:00`) using atomic Redis INCR with TTL. If the limit is hit, the Dispatch Worker stalls (BullMQ backoff) rather than failing, so no messages are lost.
2. **API Rate Limits:** The Express API uses `express-rate-limit` backed by Redis. Standard: 120 req/min for web sessions, 1,000 req/min for API keys. Webhook ingestion: 10,000 req/min exempt from standard limits.

## Callback Architecture

The Callback Architecture is how the CRM receives lifecycle events from external providers (SendGrid, Twilio) and transforms them into canonical, queryable facts in our database. This is a **critical security and reliability surface** — we are exposing public HTTP endpoints that receive unsolicited traffic from the internet. A failure here compromises attribution accuracy, deliverability monitoring, and compliance.

### Ingestion Endpoints

```
┌─────────────────────────────────────────────────────────────────────┐
│                     WEBHOOK INGRESS LAYER                           │
│                                                                     │
│  POST /webhooks/sendgrid    ←── SendGrid Event Webhook            │
│  POST /webhooks/twilio      ←── Twilio Status Callback            │
│                              ←── Twilio Incoming SMS (STOP/START) │
│                                                                     │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
```

### The Golden Rule: 200 in 3 Seconds

Every webhook handler **must** return HTTP 200 within 3 seconds, regardless of internal processing complexity. This is non-negotiable because:
- SendGrid retries webhooks that do not return 200, creating duplicate events.
- Twilio treats slow responses as failures and may degrade webhook reliability for your account.
- Long handlers block the Express event loop, starving other requests.

**Implementation pattern:**

```
Incoming Webhook
    │
    ├──▶ Express Route Handler
    │       ├──▶ 1. HMAC Signature Validation (synchronous, < 10ms)
    │       ├──▶ 2. Idempotency Check (Redis GET, < 5ms)
    │       ├──▶ 3. Enqueue BullMQ Job (Redis LPUSH, < 5ms)
    │       └──▶ 4. Return HTTP 200 (< 3s total)
    │
    └──▶ (async) BullMQ Worker processes job
```

### HMAC Signature Validation

SendGrid and Twilio sign their webhook payloads with HMAC-SHA256. Our validation flow:

1. **Extract signature** from headers:
   - SendGrid: `X-Twilio-Email-Event-Webhook-Signature` + `X-Twilio-Email-Event-Webhook-Timestamp`
   - Twilio: `X-Twilio-Signature` (URL + body signed with AuthToken)

2. **Retrieve secret** from environment variables (not the database — we do not query the DB in the hot path).

3. **Validate signature** using crypto module. If invalid, return HTTP 401 immediately (not 403 — we want provider monitoring tools to distinguish auth failures from processing failures).

4. **Replay attack prevention:** Check that the event timestamp is within 5 minutes of `now()`. Older timestamps are rejected with HTTP 401 to prevent replayed payloads.

### Event Canonicalization

Provider-specific payloads are wildly different shapes. The Callback Handler normalizes them into a single `MessageEvent` schema before any database write.

**Canonical `MessageEvent` schema:**

```
{
  messageId: UUID,           // Internal CRM message ID (resolved from provider message ID)
  customerId: UUID,          // Foreign key to Customer
  eventType: ENUM,           // QUEUED | SENT | DELIVERED | OPENED | CLICKED | BOUNCED | COMPLAINED | UNSUBSCRIBED | FAILED
  timestamp: ISO-8601,       // Provider timestamp if present, else now()
  metadata: JSONB,           // Provider-specific extras: { ip, userAgent, url, bounceReason, bounceType }
  rawPayload: JSONB          // Complete original provider payload (preserved for 30 days)
}
```

**Resolving `messageId`:**
SendGrid and Twilio return their own message IDs (`sg_message_id` and `MessageSid`). The Callback Handler maintains a reverse lookup:
- `providerMessageId` → `messageId` via a Postgres unique index on `Message(providerMessageId)`.
- If lookup fails (edge case: message dispatched just before provider assigned ID), enqueue a delayed retry job that re-attempts resolution in 30 seconds.

### Idempotency

Providers may retry webhooks on network blips. We prevent duplicate `MessageEvent` rows via a composite unique constraint:

```sql
UNIQUE (providerMessageId, eventType, timestamp)
```

However, timestamps may vary by milliseconds across retries. To handle this:
1. Compute a deterministic idempotency key: `sha256(providerMessageId + ":" + eventType + ":" + floor(timestamp / 60s))`
2. Store this key in Redis with a 1-hour TTL (`SET idempotency:callback:<key> 1 EX 3600`).
3. If the key exists, return 200 without writing to DB (acknowledged but deduplicated).
4. If the key is new, proceed with DB write.

### Opt-Out Processing

**Email:** SendGrid unsubscribe events (`unsubscribe`, `group_unsubscribe`) update `Customer.emailOptOut = true` via the analytics worker. The actual unsubscribe link in the email body is injected by the SendGrid adapter at dispatch time, not stored in our template.

**SMS:** Twilio `STOP`, `STOPALL`, `UNSUBSCRIBE`, `CANCEL`, `END`, and `QUIT` commands trigger an inbound SMS webhook (`POST /webhooks/twilio`). This is handled by a dedicated sub-handler:
1. Parse the incoming body for STOP keywords.
2. Lookup the sender phone number → `Customer.phone`.
3. Update `Customer.smsOptOut = true`.
4. Optionally enqueue an auto-responder: "You have been unsubscribed. Reply START to resubscribe." (compliance requirement).
5. `START` and `YES` commands reset `smsOptOut = false`.

### Failure Handling

| Failure Type | Handler Behavior | User Impact |
|---|---|---|
| HMAC invalid | HTTP 401, no enqueue | Event silently dropped (provider will retry) |
| Timestamp stale | HTTP 401, no enqueue | Event silently dropped |
| Message ID not found | Enqueue delayed retry job (max 3 retries) | Event processing delayed up to 90s |
| DB write failure | Enqueue analytics worker retry | Event may appear delayed in dashboard |
| Worker crash | BullMQ auto-retry per retry policy | Event eventually processed or lands in DLQ |

### Monitoring & Alerting

- **Webhook latency:** Prometheus histogram `webhook_duration_seconds` with 95th percentile < 100ms.
- **Webhook volume:** Counter `webhooks_received_total` tagged by provider and event type.
- **Invalid signature rate:** Alert if > 0.1% of webhooks fail HMAC in a 5-minute window (indicates secret rotation mismatch or attack).
- **Unresolved message ID rate:** Alert if > 1% of callbacks cannot resolve a `messageId` after 90 seconds (indicates dispatch/tracking race condition).

---

## Redis Usage

Redis is a **multi-purpose dependency** in this architecture. It is simultaneously a job queue (BullMQ), a session store, a cache, a rate limiter, and a pub/sub bus. This concentration of responsibility creates a single point of failure if not managed carefully.

### Logical Database Separation

We use Redis `SELECT` to partition data by function. This prevents keyspace collision and simplifies eviction policies.

| DB Number | Purpose | Key Prefix | Max Memory % | Eviction |
|---|---|---|---|---|
| DB 0 | Application Cache | `cache:` | 40% | `allkeys-lru` |
| DB 1 | BullMQ Queues | `bull:` | 30% | `noeviction` |
| DB 2 | Sessions | `session:` | 10% | `allkeys-lru` |
| DB 3 | Rate Limiting | `ratelimit:` | 15% | `allkeys-lru` |
| DB 4 | Pub/Sub (SSE) | `sse:` | 5% | `allkeys-lru` |

**Why not Redis Cluster at MVP?** A single Redis instance with AOF persistence handles our initial throughput (5,000 msgs/min, ~1,000 req/s). Cluster adds operational complexity (resharding, multi-key command restrictions) we do not need yet. We will migrate to Redis Cluster when queue memory exceeds 4 GB or when we need multi-AZ fault tolerance.

### Cache Layer (DB 0)

**What we cache:**
- **Segment counts:** `cache:segment:<segmentId>:count` → integer. TTL: 5 minutes. Updated on segment creation or manual refresh.
- **Campaign stats (dashboard):** `cache:campaign:<campaignId>:stats` → JSON. TTL: 60 seconds. Stale data is acceptable for dashboards.
- **Brand voice prompts:** `cache:brandvoice:<accountId>` → string. TTL: 1 hour. Reduces repeated DB lookups during bulk message generation.
- **Customer lookup by email hash:** `cache:customer:email:<hash>` → customerId. TTL: 10 minutes. Accelerates dedup in ingestion.

**What we do NOT cache:**
- `Customer` full profiles (too large, high write rate via orders).
- `MessageEvent` aggregates (these are denormalized in `CampaignStats` instead).
- Any data subject to GDPR right-to-erasure (cache invalidation on deletion hook).

### Session Store (DB 2)

- Magic-link sessions: `session:<sessionToken>` → `{ userId, accountId, role, expiresAt }`. TTL: 7 days (refresh token lifetime).
- JWT access token blacklist: `session:blacklist:<jti>` → `1`. TTL: 15 minutes (access token expiry).

**Why Redis and not PostgreSQL for sessions?**
- Session reads happen on every authenticated request (120 req/min per user). Redis latency (< 1ms) vs. PostgreSQL latency (~5ms) is meaningful at scale.
- Session data is ephemeral — TTL-based eviction is exactly what we need.

### Rate Limiting (DB 3)

- **API rate limits:** `ratelimit:api:<key>:<window>` → counter. Window: 1 minute. TTL: 1 minute.
- **Provider rate limits:** `ratelimit:provider:sendgrid:<YYYY-MM-DD-HH-MM>` → counter. Window: 1 minute. TTL: 2 minutes (to avoid edge-of-window bursts).
- **Gemini rate limits:** `ratelimit:ai:gemini:<accountId>` → counter. Window: 1 minute. TTL: 1 minute.

All rate limit counters use `INCR` with `EXPIRE` in a Redis pipeline for atomicity.

### Pub/Sub (DB 4)

Used for **Server-Sent Events (SSE)** on the campaign live tracking view:
- When a `MessageEvent` is written, the Callback Handler publishes to `sse:campaign:<campaignId>`.
- Next.js Server Components (or API route holding SSE connections) subscribe to this channel and forward events to connected browsers.
- Connection count per campaign is capped at 10 SSE clients to prevent Redis pub/sub channel saturation.

### Memory Estimation

For a target of 1M customers and 1M messages/month:

| Data Type | Avg Size | Count | Total |
|---|---|---|---|
| BullMQ jobs (active + delayed) | 500 bytes | 10,000 | 5 MB |
| BullMQ job metadata Streams | 200 bytes/job × 1M jobs/month | — | ~200 MB/month (compacted) |
| Session records | 200 bytes | 1,000 | 200 KB |
| Cache entries | 100 bytes | 50,000 | 5 MB |
| Rate limit keys | 50 bytes | 10,000 | 500 KB |
| SSE pub/sub channels | minimal | 100 | negligible |
| **Estimated Total** | | | **~250 MB** |

This is well within a single Redis instance (even `cache.t3.micro` has 500 MB). Growth headroom to 10× before vertical scaling.

### Persistence Configuration

- **AOF (Append-Only File):** Enabled with `appendfsync everysec`. This gives us <1s data loss on crash. Critical for BullMQ job durability.
- **RDB snapshots:** Every 15 minutes. Used for faster restarts, not primary durability.
- **Why not AOF always?** `appendfsync always` guarantees zero data loss but halves Redis throughput. We accept the 1-second window because jobs are idempotent (can be replayed from DLQ or source).

### Connection Management

- **Prisma:** Connection pool size = 10 per worker process. With 6 worker types × 3 replicas = 180 connections. We set PostgreSQL `max_connections = 200` and introduce PgBouncer at 500+ connections.
- **Redis:** Connection pool size = 20 per process. Redis handles 10,000+ concurrent connections, so this is never the bottleneck.
- **BullMQ:** Each worker maintains 2 Redis connections (1 for commands, 1 for blocking operations). This is managed internally by BullMQ.

## Database Design Strategy

The database is the **system of record** for everything except ephemeral session data and cached aggregates. Every architectural decision here trades query performance against write throughput, consistency against availability, and normalization against read speed.

### Schema Philosophy: Normalized Core, Intentional Denormalization

We follow a **mostly-normalized** relational schema with **strategic denormalization** only where query patterns demand it. The Prisma schema is organized into three logical groups:

1. **Core Entities** (fully normalized): `Account`, `Customer`, `Order`, `Audience`, `Campaign`, `Message`
2. **Event Stream** (append-only, immutable): `MessageEvent`, `CustomerImportJob`, `SegmentQueryLog`, `AiGenerationLog`
3. **Read Optimizations** (denormalized, computed): `CampaignStats`

**Rule of thumb:** If a query runs more than 100× per hour and requires >2 JOINs or aggregates over >100K rows, we consider denormalization.

### Indexing Strategy

| Table | Index | Purpose | Type |
|---|---|---|---|
| `Customer` | `emailHash` (UNIQUE) | O(1) deduplication lookup | Hash (B-tree backed) |
| `Customer` | `phoneNormalized` (UNIQUE, partial) | Deduplication fallback for email-less records | Partial B-tree |
| `Customer` | `(accountId, createdAt)` | Pagination + account isolation | Composite B-tree |
| `Order` | `(externalId, source)` (UNIQUE) | Idempotency for webhook ingestion | Composite B-tree |
| `Order` | `(accountId, customerId)` | Fetch customer order history | Composite B-tree |
| `Order` | `(createdAt)` | Time-series queries, LTV windows | B-tree |
| `Campaign` | `(accountId, status)` | Dashboard list filtering | Composite B-tree |
| `Campaign` | `(scheduledAt)` | Scheduled campaign dispatch polling | B-tree |
| `Message` | `(campaignId, status)` | Per-campaign status counts | Composite B-tree |
| `Message` | `(customerId, createdAt)` | Customer communication history | Composite B-tree |
| `MessageEvent` | `(messageId, eventType)` | Event timeline per message | Composite B-tree |
| `MessageEvent` | `(customerId, eventType, timestamp)` | Cohort analysis | Composite B-tree |
| `MessageEvent` | `(messageId, eventType, timestamp)` (UNIQUE) | Idempotency | Composite B-tree |
| `CampaignStats` | `(campaignId)` (UNIQUE) | Fast campaign aggregate lookup | B-tree |

**Indexing trade-off:** Every index speeds up reads but slows down writes. For `MessageEvent` — our highest-write table (~10 events per message) — we accept 3 indexes because read patterns (dashboard queries, cohort analysis, idempotency checks) are equally critical. If write throughput becomes the bottleneck, we will drop the cohort index and compute cohorts via periodic batch jobs.

### JSONB Strategy

We use PostgreSQL JSONB for three purposes:

1. **Semi-structured provider data:** `MessageEvent.rawPayload` and `MessageEvent.metadata` store provider-specific blobs. JSONB allows us to add new provider fields without migrations, while GIN indexes enable fast `?` and `@>` queries for debugging.
2. **Line items:** `Order.lineItems` stores `{ productId, sku, name, qty, unitPrice, total }[]`. Normalizing line items to a separate `OrderLineItem` table is purer, but for MVP we accept JSONB because: (a) line items are rarely queried independently, (b) order writes are 10× more frequent than line-item reads, (c) Prisma's JSON filtering (`path`) is sufficient for "find orders containing SKU X."
3. **Segment definitions:** `Audience.definition` stores `{ type: "ai" | "rule", query: string | object }`. Rules and AI queries have different shapes; JSONB accommodates both without schema polymorphism.

**When to normalize JSONB:** If we begin running analytics queries like "total revenue by SKU across all orders" more than once per hour, we will migrate `lineItems` to a normalized `OrderLineItem` table with a materialized view for aggregations.

### Denormalization Decisions

#### `CampaignStats` Table

This is our only intentionally denormalized table at MVP.

```prisma
model CampaignStats {
  id                String  @id @default(uuid())
  campaignId        String  @unique
  sentCount         Int     @default(0)
  deliveredCount    Int     @default(0)
  openCount         Int     @default(0)
  clickCount        Int     @default(0)
  bounceCount       Int     @default(0)
  failedCount       Int     @default(0)
  revenueAttributed Decimal @default(0) @db.Decimal(12, 2)
  campaign          Campaign @relation(fields: [campaignId], references: [id])
}
```

**Why denormalize?** Computing campaign aggregates from `MessageEvent` at query time is `O(messages × events)` — a campaign with 50K messages and 10 events each = 500K rows scanned. Dashboards load in 2 seconds with denormalized stats; they would timeout at 30+ seconds without.

**Update strategy:** Atomic `increment` operations triggered by callback events:

```typescript
prisma.campaignStats.update({
  where: { campaignId },
  data: { openCount: { increment: 1 } }
})
```

**Drift risk:** If an event is processed twice (before idempotency kicks in), counts inflate. Mitigation: composite unique constraint on `(messageId, eventType, timestamp)` plus a nightly `reconciliation` BullMQ job that audits `CampaignStats` against raw `MessageEvent` counts.

**Reversal condition:** If we need real-time cohort-level filtering ("show open rate for customers with LTV > $500"), `CampaignStats` is too coarse. We would then migrate to ClickHouse or a materialized view per cohort dimension. Not at MVP.

### Migration Policy

1. **Migration generation:** Every schema change requires `prisma migrate dev --create-only` followed by a human review of the generated SQL. No auto-applied migrations in production.
2. **Naming convention:** `YYYYMMDDHHMMSS_descriptive_name.sql` (Prisma default).
3. **Zero-downtime migrations:**
   - **Adding columns:** `DEFAULT` values are set at the application layer, not the DB, to avoid locking the table during `ALTER TABLE` on large tables.
   - **Adding indexes:** Use `CREATE INDEX CONCURRENTLY` (via Prisma `shadowDatabase` or raw SQL migration) to avoid table locks.
   - **Removing columns:** Rename to `_deprecated_<column>` first, remove from Prisma schema, wait 1 deploy cycle, then drop in a follow-up migration.
   - **Renaming tables:** Create new table, dual-write during deploy, backfill, switch reads, drop old table. Never rename in-place on production.
4. **Rollback plan:** Every migration file includes a `--! Down` section with explicit rollback SQL. Rollbacks are tested in staging before production deploy.
5. **Staging parity:** Staging database is restored from a sanitized production snapshot weekly. This catches migration failures that only appear with real data distributions.

### Partitioning Strategy (Future)

At MVP, we do not partition tables. The `MessageEvent` table will grow fastest (~10 events × 1M messages/month = 10M rows/month). We will monitor table size and query latency monthly.

**Partitioning trigger:** When `MessageEvent` exceeds 100M rows or `SELECT` queries on time ranges exceed 5 seconds.

**Partitioning plan:**
- `MessageEvent` partitioned by range on `createdAt` (monthly partitions).
- `CustomerImportJob` partitioned by range on `createdAt` (monthly partitions, old partitions dropped after 90 days).
- `Order` partitioned by hash on `accountId` if we exceed 10M customers and need multi-tenant query isolation.

### Audit & Logging Tables

These tables are write-only for the application and read-only for analytics/debugging:

- `SegmentQueryLog`: Every AI-generated query (input, raw LLM output, validation result, executed Prisma query, latency). Retention: 90 days.
- `AiGenerationLog`: Every Gemini call (input tokens, output tokens, cost, latency, model version). Retention: 90 days.
- `MessageEvent`: Immutable event stream. Retention: 365 days (configurable per account for compliance).
- `CustomerImportJob`: Ingestion audit trail. Retention: 30 days.

**Why separate audit tables from core entities?** Audit data is high-write, low-read, and query patterns are time-series ("show me errors from yesterday"). Separating it reduces bloat on core tables and makes archival straightforward.

---

## Scalability Discussion

Scalability is not about handling infinite traffic — it is about knowing exactly which component will fail first, at what threshold, and what mitigation exists. This section maps each bottleneck and its resolution path.

### Throughput Benchmarks (MVP Targets)

| Metric | MVP Target | Saturated At | Mitigation |
|---|---|---|---|
| Customer ingestion | 10K records/min | 50K/min | Vertical DB scaling + ingestion worker replicas |
| Order ingestion | 5K records/min | 20K/min | Webhook batching + read replicas |
| Campaign dispatch | 5K messages/min | 15K/min | Dispatch worker replicas + provider rate limit negotiation |
| Message events | 50K events/min | 100K/min | Webhook handler horizontal scaling + event partitioning |
| Dashboard queries | 100 concurrent | 500 concurrent | Read replicas + Redis cache hit rate > 80% |
| AI generation | 100 segments/min | 500/min | Gemini quota increase + generation worker replicas |
| API requests | 1K req/min | 5K/min | API container horizontal scaling + ALB |

### Horizontal Scaling Paths

#### Scaling the Frontend (Next.js)
- Next.js 15 in `standalone` mode runs as a Node.js server behind a load balancer.
- State is externalized to Redis (sessions) and PostgreSQL (data). Any container can handle any request.
- Scaling trigger: CPU > 70% or p95 response time > 500ms.
- Action: Increase container replicas. No code changes needed.

#### Scaling the API (Express.js)
- Express is stateless. Sessions are in Redis; business state is in PostgreSQL.
- Scaling trigger: CPU > 70%, memory > 80%, or request queue depth > 100.
- Action: Increase container replicas. ALB distributes traffic round-robin.
- **Caution:** Scaling Express replicas increases Prisma connection count. Each replica holds a connection pool (default 10). At 10 API replicas, that's 100 connections — well within PostgreSQL defaults (100), but we monitor and add PgBouncer at 200+.

#### Scaling Workers (BullMQ)
- Workers are the most elastic component. They consume jobs from Redis — adding a worker is pure horizontal scaling.
- Scaling trigger per queue:
  - `ingestion`: queue depth > 1,000 jobs
  - `dispatch`: queue depth > 5,000 jobs or provider rate limit headroom available
  - `ai.generation`: Gemini API quota utilization < 80%
  - `aggregate.recompute`: queue depth > 500 jobs
- Action: Increase worker pod replicas via Kubernetes HPA or Docker Compose `replicas`.

### Database Scaling Path

**Phase 1: Vertical Scaling (Current - 1M customers)**
- Single PostgreSQL instance on managed service (RDS `db.r6g.xlarge` or equivalent).
- 4 vCPU, 32 GB RAM, 1,000 max connections.
- Handles ~5,000 TPS comfortably.

**Phase 2: Read Replicas (1M–5M customers)**
- Add 1–2 read replicas for analytics queries and dashboard reads.
- Write load stays on the primary. Reads are split:
  - Primary: writes, real-time queries, segment execution.
  - Replica 1: dashboard aggregates, reporting, health checks.
  - Replica 2: ad-hoc analytics, internal BI queries.
- Prisma does not natively support read replica routing, so we implement a thin wrapper: `prismaRead` vs. `prismaWrite`. All dashboard queries route to `prismaRead`.

**Phase 3: Connection Pooling (2M+ customers)**
- Introduce PgBouncer in transaction pooling mode between API/workers and PostgreSQL.
- Reduces idle connections from 200+ to ~50 active.
- Prisma connection pool size reduced from 10 to 5 per process.

**Phase 4: Sharding (10M+ customers)**
- Shard by `accountId` using Citus or manual application-level sharding.
- Each shard holds ~1M customers. Cross-account queries are rare (we never JOIN across accounts).
- Migration plan: Write a dual-write phase (write to old + new shard), backfill, cutover reads, decommission old shard.
- **This is a 6-month project.** Do not start before clear evidence that vertical + read replicas + pooling are insufficient.

### Redis Scaling Path

**Phase 1: Single Instance (Current - 5K msgs/min)**
- `cache.r6g.large` (13 GB memory, 2 vCPU).
- Handles queue + cache + sessions in separate logical DBs.

**Phase 2: Redis Cluster (10K+ msgs/min)**
- Migrate to Redis Cluster when single-node memory exceeds 8 GB or queue CPU > 70%.
- BullMQ supports Redis Cluster natively.
- Queue data is hash-tagged (`bull:queueName`) to ensure a single slot per queue, preserving job ordering.

**Phase 3: Separate Redis for Queues vs. Cache (25K+ msgs/min)**
- Isolate BullMQ to a dedicated Redis instance (or Elasticache cluster) to prevent cache eviction from queue memory pressure.
- Cache + sessions move to a separate Redis instance with `allkeys-lru`.

### Bottleneck Analysis

| Component | First Failure Mode | Threshold | Early Warning Signal |
|---|---|---|---|
| PostgreSQL primary | Write I/O saturation | 10K writes/sec | `blks_hit / (blks_hit + blks_read)` < 99% |
| PostgreSQL connections | Connection exhaustion | 200 active | `pg_stat_activity` count > 180 |
| Redis memory | OOM eviction | 8 GB used | `used_memory` > 7 GB |
| Redis CPU | Event loop saturation | 80% CPU | `instantaneous_ops_per_sec` > 200K |
| Gemini API | Quota exhaustion | 1,500 RPM | 429 rate limit errors > 1% |
| SendGrid | Provider rate limit | 100 req/sec | 429 errors from provider adapter |
| Express API | Event loop lag | 500ms p99 latency | Node.js `eventLoopLag` > 100ms |
| Next.js SSR | Memory leak / build size | 2 GB per container | Container restarts > 1/hour |

### Scaling Cost Model

| Scale Point | Customers | Messages/Month | DB Instance | Redis | Workers | Est. Monthly Infra Cost |
|---|---|---|---|---|---|---|
| MVP | 100K | 500K | db.r6g.large ($300) | cache.r6g.large ($250) | 3 pods | ~$800 |
| Growth | 1M | 5M | db.r6g.xlarge ($600) | cache.r6g.xlarge ($500) | 6 pods | ~$1,800 |
| Scale | 5M | 25M | db.r6g.2xlarge + 2 replicas ($2,000) | Redis Cluster ($1,200) | 12 pods | ~$5,000 |
| Enterprise | 10M | 50M | Citus shards ($5,000) | Redis Cluster ($2,500) | 20 pods | ~$12,000 |

*Note: Costs assume AWS us-east-1 on-demand pricing. Reserved instances reduce these by 40–60%.*

## Tradeoffs

Every architectural decision is a bet. The following trade-offs are the ones that will most heavily influence the system's evolution, operational cost, and team velocity. For each, I state the decision, the rationale, and the **reversal condition** — the specific signal that tells us it is time to reconsider.

---

### T1: Modular Monolith vs. Microservices

**Decision:** Build a modular monolith with explicit service seams (Campaign Service + Channel Service in the same deployable unit).

**Rationale:**
- A 3-engineer team cannot operate a distributed system effectively. Service mesh, distributed tracing, multi-service deployments, and cross-service debugging are force multipliers for large teams and force subtractors for small ones.
- Network latency between services adds 5–20ms per hop. For a campaign dispatch loop that already involves 3 hops (API → Worker → Channel Service → Provider), adding inter-service HTTP calls and serialization overhead is measurably slower.
- Shared Prisma schema and PostgreSQL instance means zero data consistency concerns. No saga patterns, no distributed transactions, no eventual consistency headaches for core business data.
- The Channel Service is already architecturally isolated behind an internal API. Extracting it later is a configuration change (new Dockerfile, new env vars), not a refactor.

**Reversal condition:** Extract the Channel Service when either:
- The team grows to 8+ engineers and CI/CD contention becomes the bottleneck (monolith deploys take >15 minutes).
- Campaign dispatch requires independent scaling from API traffic (e.g., API needs 2 replicas but dispatch needs 20 during Black Friday). At that point, deploy the Channel Service as a standalone container with its own HPA.
- We add a third major bounded context (e.g., a Billing Service) and the monolith image exceeds 2 GB.

---

### T2: Prisma ORM vs. Drizzle / Raw SQL

**Decision:** Use Prisma 5.x as the primary ORM, with escape hatches to `$queryRaw` for hot paths.

**Rationale:**
- Prisma's type generation is unmatched for TypeScript full-stack teams. The generated types propagate from schema → API → frontend automatically, eliminating an entire class of contract-mismatch bugs.
- Migration engine is battle-tested. `prisma migrate dev` generates safe DDL, handles shadow databases for diffing, and supports baselining for existing schemas.
- Drizzle is lighter and more SQL-native, but its migration story is immature (as of mid-2026). Raw SQL removes all migration tooling and type safety.
- The ~10–20% runtime overhead of Prisma's query engine is acceptable for our throughput (5,000 writes/min). At 50,000 writes/min, we would feel the overhead and need `$queryRaw` for critical paths.

**Reversal condition:** Switch primary query layer when:
- Prisma query engine latency exceeds 20% of total API latency in production traces.
- We need features Prisma does not support (e.g., PostgreSQL row-level security policies, complex CTEs, lateral joins).
- Drizzle or another ORM achieves feature parity on migrations and type generation. At that point, the migration cost is justified by the performance gain.

---

### T3: Denormalized CampaignStats vs. Real-Time Aggregates

**Decision:** Maintain a denormalized `CampaignStats` table updated incrementally by event workers, rather than computing aggregates from `MessageEvent` at query time.

**Rationale:**
- A campaign with 50K messages and 10 events each generates 500K `MessageEvent` rows. `COUNT(*)` and `SUM` over this table for every dashboard refresh is `O(n)` on a fast-growing dataset.
- Denormalized stats reduce dashboard query time from 30+ seconds to < 200ms.
- Atomic `increment` operations (`openCount: { increment: 1 }`) are safe under concurrent event processing because Prisma issues `UPDATE ... SET open_count = open_count + 1` at the SQL level.
- The drift risk is mitigated by idempotency keys on events and a nightly reconciliation job.

**Reversal condition:** Revert to real-time computing when:
- We need cohort-level filtering on campaign stats (e.g., "show open rate for VIPs only"). `CampaignStats` is too coarse for this.
- Drift exceeds 0.5% after reconciliation for 3 consecutive nights, indicating a systemic bug in the incremental update path.
- We migrate to a column-store database (ClickHouse, DuckDB) where `COUNT(*)` over 500M rows is sub-second. At that point, denormalization is unnecessary complexity.

---

### T4: Per-Message BullMQ Jobs vs. Batched Dispatch

**Decision:** Create one BullMQ job per message, not one job per campaign batch.

**Rationale:**
- Independent retry granularity: if message #42 fails with a 500 from SendGrid, only job #42 retries. In a batched approach, the entire batch (e.g., 1,000 messages) would fail and retry, creating unnecessary provider load and duplicate sends.
- Independent observability: each job has its own BullMQ job ID, progress, logs, and failure reason. Debugging "why did this specific message bounce?" is trivial.
- BullMQ handles millions of jobs efficiently via Redis Streams. 50K jobs in a queue consumes ~25 MB of Redis memory — negligible.
- Batched dispatch adds complexity: batch size tuning, partial failure handling, batch-level idempotency. These are solvable problems, but they are problems we do not need at MVP.

**Reversal condition:** Switch to batched dispatch when:
- Redis memory pressure from job metadata exceeds 4 GB (approx. 8M queued messages).
- Provider APIs support native batching with significant cost savings (e.g., SendGrid batch API at 50% lower per-message cost).
- Campaign sizes routinely exceed 100,000 messages and queue depth monitoring shows worker starvation. At that point, batch sizes of 1,000 messages reduce job count by 100×.

---

### T5: Single Redis Instance vs. Separate Queue/Cache Infrastructure

**Decision:** Use one Redis instance with logical database separation (DB 0 for cache, DB 1 for queues, etc.).

**Rationale:**
- Operational simplicity: one endpoint, one set of credentials, one monitoring dashboard, one backup policy.
- Redis memory for our MVP workload is ~250 MB total. Splitting this across 4 separate instances is wasteful and over-engineered.
- Logical databases (`SELECT 0`, `SELECT 1`) provide namespace isolation without multi-instance overhead. BullMQ supports logical databases natively.
- Redis single-threaded event loop means one instance handles all workloads sequentially, but our combined workload (~1,000 ops/sec) is well below Redis saturation (~100,000+ ops/sec).

**Reversal condition:** Separate into dedicated instances when:
- Cache eviction starts evicting hot keys because queue memory has grown. Monitor `evicted_keys` metric.
- BullMQ job volume causes Redis CPU > 70% sustained, impacting cache read latency.
- We need Redis Sentinel or Redis Cluster for high availability. At that point, separating cache (which can tolerate brief downtime) from queues (which cannot) allows different HA strategies.

---

### T6: Gemini API vs. OpenAI / Anthropic

**Decision:** Use Gemini as the primary AI provider, with an `AiProvider` abstraction interface.

**Rationale:**
- Cost: Gemini 1.5 Flash pricing is ~30% lower than GPT-4-turbo for high-volume text generation at comparable quality.
- Native JSON mode: Gemini reliably returns structured JSON without additional prompting gymnastics, which is critical for our segment-generation workflow.
- Multilingual performance: Gemini shows stronger performance for non-English e-commerce copy, which matters for our target global brands.
- Abstraction: The `AiProvider` interface means swapping to OpenAI or Anthropic is a one-file change (`GeminiProvider.ts` → `OpenAiProvider.ts`). We are not locked in.

**Reversal condition:** Switch primary provider when:
- Gemini latency p99 exceeds 500ms for 7 consecutive days, causing campaign dispatch delays.
- Gemini quality scores (human review) drop below 3.5/5 for 2 consecutive sprints.
- OpenAI or Anthropic releases a model with significantly better JSON adherence or 50%+ cost reduction. The abstraction makes this switch a sprint-long task, not a quarter-long migration.

---

### T7: AOF Everysec vs. AOF Always / RDB-Only

**Decision:** Enable Redis AOF with `appendfsync everysec`, plus periodic RDB snapshots.

**Rationale:**
- `everysec` gives us <1s data loss on crash. For our use case (queues, sessions, cache), losing 1 second of jobs is acceptable because jobs are either idempotent or replayable from source.
- `always` guarantees zero data loss but halves Redis throughput. We are not a financial ledger — we do not need that guarantee.
- RDB-only (no AOF) gives fast restarts but could lose minutes of data. For BullMQ queues, losing even 30 seconds of jobs means campaigns stall and users complain.
- The combination of AOF (durability) + RDB (fast restart) is the industry standard for queue-backed Redis deployments.

**Reversal condition:** Switch persistence strategy when:
- We migrate to Redis Cluster or Redis Enterprise, which offers replication-based durability that makes AOF optional.
- BullMQ introduces a persistent log backend (e.g., Kafka integration) that removes Redis as the sole durability layer.
- Redis memory pressure becomes critical and AOF file size causes disk I/O saturation. At that point, we may switch to `appendfsync no` with more frequent RDB snapshots.

---

### T8: Next.js 15 App Router vs. Pages Router

**Decision:** Use Next.js 15 App Router with Server Components for the dashboard.

**Rationale:**
- Server Components fetch data co-located with rendering, reducing client-side JavaScript by 30–50% for data-heavy dashboards.
- Partial prerendering (PPR) in Next.js 15 allows static shells with dynamic streaming content, improving perceived load time.
- Server Actions replace API route boilerplate for mutations — a single `use server` function handles form submission, validation, and DB writes without a separate REST endpoint.
- Pages Router is stable and well-understood, but it requires `getServerSideProps` / `getStaticProps` which do not support the granular component-level data fetching that Server Components enable.

**Reversal condition:** Revert to Pages Router when:
- Next.js App Router introduces a regression in a critical path (e.g., Server Actions fail silently in production) and the fix timeline is >2 weeks.
- The team's learning curve causes a 20% velocity drop for 2 consecutive sprints. At that point, the DX cost outweighs the performance benefit.
- We discover that Prisma + Server Components have a memory leak or connection pool exhaustion pattern that cannot be resolved via `unstable_cache` or React `cache()`.

---

### T9: Express.js 4.x vs. Fastify / NestJS

**Decision:** Use Express.js 4.x (with a migration path to 5.x) for the API layer.

**Rationale:**
- Express is boring, boring is good. We know its middleware ecosystem (passport, helmet, cors, rate-limit), performance characteristics, and failure modes cold.
- Fastify is faster (30% lower latency in benchmarks) but its ecosystem is smaller and plugin API changes frequently between major versions.
- NestJS introduces DI containers, decorators, and module systems that add abstraction overhead. For a 3-engineer team, this is premature architecture.
- Express 5.x is in RC and removes the error-handling quirk of 4.x (async errors crash the process unless wrapped). We will migrate when Express 5.x stabilizes and our critical middleware supports it.

**Reversal condition:** Switch framework when:
- Express 5.x is abandoned or does not release GA within 12 months, leaving us on an unmaintained branch.
- API latency p99 exceeds 300ms and profiling shows Express middleware overhead as the root cause (not Prisma, not DB).
- The team grows to 8+ engineers and NestJS's DI/module structure would improve code discoverability and testability more than it costs in learning curve.

---

### T10: PostgreSQL vs. Managed Document Store (MongoDB, DynamoDB)

**Decision:** Use PostgreSQL 16 as the primary database, with JSONB for semi-structured data.

**Rationale:**
- Relational integrity: `Customer` → `Order` → `Message` → `MessageEvent` is a natural relational graph. Foreign keys, transactions, and ACID guarantees prevent data anomalies.
- Query flexibility: Marketing teams ask ad-hoc questions like "customers who ordered in June but didn't open emails in July." SQL handles this natively. Document stores require aggregation pipelines that are harder to write and slower to execute.
- JSONB bridges the gap: we get document-like flexibility for `lineItems` and `rawPayload` without sacrificing relational power.
- Operational maturity: Managed PostgreSQL (RDS, Cloud SQL) has better backup, monitoring, and tooling than managed MongoDB at comparable price points.

**Reversal condition:** Migrate to a document store when:
- `MessageEvent` exceeds 100M rows and time-series partitioning in PostgreSQL causes maintenance overhead (VACUUM bloat, slow DDL). At that point, we might move events to TimescaleDB or ClickHouse, not MongoDB.
- We need globally distributed multi-region writes with <50ms latency. PostgreSQL primary-replica replication cannot achieve this, and DynamoDB Global Tables or CockroachDB would be the replacement.
- The schema becomes so polymorphic that relational constraints are more burden than benefit. For our current model, this is not on the horizon.
