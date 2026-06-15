# AI-Native Mini CRM for Reaching Shoppers

## Product Requirements Document (PRD)

**Company:** Xeno  
**Author:** Senior Staff Engineer, Platform Architecture  
**Date:** 2026-06-14  
**Status:** Draft v1.0  
**Classification:** Internal — Engineering & Product Alignment

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [User Personas](#user-personas)
3. [User Journeys](#user-journeys)
4. [Functional Requirements](#functional-requirements)
   1. [Customer Ingestion](#fr1-customer-ingestion)
   2. [Order Ingestion](#fr2-order-ingestion)
   3. [AI Audience Segmentation](#fr3-ai-audience-segmentation)
   4. [Campaign Creation](#fr4-campaign-creation)
   5. [AI Message Generation](#fr5-ai-message-generation)
   6. [Separate Channel Service](#fr6-separate-channel-service)
   7. [Callback-Based Communication Tracking](#fr7-callback-based-communication-tracking)
   8. [Analytics Dashboard](#fr8-analytics-dashboard)
5. [Non-Functional Requirements](#non-functional-requirements)
6. [API Requirements](#api-requirements)
7. [Technical Architecture](#technical-architecture)
8. [AI-Native Workflow](#ai-native-workflow)
9. [Success Metrics](#success-metrics)
10. [Features Intentionally Excluded](#features-intentionally-excluded)
11. [MVP Acceptance Criteria](#mvp-acceptance-criteria)
12. [Definition of Done](#definition-of-done)

---

## Executive Summary

### Vision

Xeno is building an **AI-Native Mini CRM** purpose-built for e-commerce and retail teams whose primary goal is to understand shoppers and reach them with timely, personalized communication. Unlike bloated, legacy CRMs that force teams to export data, manually build segments in spreadsheets, and copy-paste messages into standalone ESPs, our CRM unifies **customer identity**, **order intelligence**, **AI-driven segmentation**, **campaign orchestration**, and **outcome analytics** into a single, opinionated platform.

The "mini" in the name is intentional. We are not rebuilding Salesforce. We are building the *smallest possible surface area* that lets a mid-sized e-commerce team go from raw shopper data to a sent campaign in under 15 minutes. Every feature we ship is evaluated against a single litmus test: *does this reduce the time-to-message for a non-technical marketer?*

### Why Now

We have observed a recurring pattern across our portfolio companies and partner stores:

1. **Data lives everywhere** — Shopify, WooCommerce, custom carts — but it rarely lands in a system where marketing can act on it.
2. **Segmentation is guesswork** — marketers rely on static rules ("spent > $100", "signed up 30 days ago") rather than dynamic, behavioral patterns.
3. **Message creation is a bottleneck** — copywriting approval cycles and lack of personalization at scale lead to generic blasts and declining engagement.
4. **Channel fragmentation** — email, SMS, WhatsApp, and push notifications are managed in separate UIs with no unified view of delivery or response.
5. **Attribution is broken** — there is no closed-loop view connecting a campaign send to an order placed.

This CRM solves those five problems with an architecture that is modern (Next.js 15, Express, Prisma, PostgreSQL), scalable (Redis + BullMQ for job orchestration), and genuinely AI-native (Gemini API woven into segmentation and message generation workflows, not tacked on as a chatbot).

### Target Users

- **Marketing Managers** at mid-market e-commerce brands ($5M–$100M GMV) who run weekly retention and reactivation campaigns.
- **E-commerce Operations Leads** who manage catalog, inventory, and customer data hygiene.
- **Founding Engineers / CTOs** at early-stage retail startups who need a CRM they can self-host, extend, and trust.

### Scope of This Document

This PRD defines the **MVP** of the AI-Native Mini CRM. It details the eight core functional pillars, the API contract surface, the non-functional guarantees we intend to hold, the AI workflow architecture, and — critically — what we are *deliberately* excluding so we do not scope-creep our way into a two-year build.

---

## User Personas

### Persona 1: Maya — The Marketing Manager

| Attribute | Detail |
|---|---|
| **Role** | Senior Marketing Manager |
| **Company Profile** | $20M GMV direct-to-consumer apparel brand |
| **Technical Skill** | Low. Can use GA4 and Klaviyo. Does not know SQL. Fears Excel pivot tables. |
| **Goals** | Increase repeat purchase rate; reduce churn in the 60–90 day cohort; launch campaigns without waiting for engineering. |
| **Pain Points** | Building segments takes 2+ hours. Copy gets stuck in review. No visibility into SMS vs. email performance side-by-side. |
| **Success Looks Like** | She uploads a customer CSV on Monday, the AI suggests a "likely-to-churn" segment on Tuesday, she approves AI-generated copy and hits send on Wednesday. |

### Persona 2: Raj — The E-commerce Ops Lead

| Attribute | Detail |
|---|---|
| **Role** | Operations Lead |
| **Company Profile** | Fast-growing CPG startup with 3 Shopify stores and 1 custom headless storefront |
| **Technical Skill** | Medium. Comfortable with APIs, webhooks, and Zapier. Has written a Python script once. |
| **Goals** | Keep customer and order data synced in real time; ensure data quality before marketing acts on it. |
| **Pain Points** | Duplicate customer records across stores. Order refunds not reflected in CRM, causing marketing to message churned customers with upsells. |
| **Success Looks Like** | All four storefronts push data into the CRM via a standardized ingestion API. Refunds and cancellations update customer LTV automatically. |

### Persona 3: Alex — The Founding Engineer

| Attribute | Detail |
|---|---|
| **Role** | CTO / Founding Engineer |
| **Company Profile** | Seed-stage startup, 3 engineers, needs a CRM they can deploy and customize |
| **Technical Skill** | High. Builds full-stack. Evaluates tools on extensibility and data ownership. |
| **Goals** | Choose infrastructure that scales to Series B without a rewrite. Own the data. Avoid vendor lock-in. |
| **Pain Points** | SaaS CRMs charge per-contact and restrict schema changes. Cannot run custom analytics on raw event data. |
| **Success Looks Like** | A self-hosted or managed deployment with full PostgreSQL access, a clean Prisma schema they can extend, and a channel service they can swap for their own provider. |

---

## User Journeys

### Journey 1: From Raw Data to First Campaign (Maya)

1. **Ingestion** — Maya asks Raj to push the latest Shopify customer export into the CRM via CSV upload or API. The system normalizes emails, deduplicates phone numbers, and flags malformed records.
2. **Context Enrichment** — Order history is linked to each customer profile. The CRM computes 30/60/90-day LTV and flags VIPs.
3. **AI Segmentation** — Maya opens the "Audiences" tab and clicks "Generate Segments." The Gemini-powered engine analyzes purchase recency, frequency, and monetary value to suggest three segments: "Champions," "At Risk," and "New Potentials."
4. **Campaign Creation** — Maya selects "At Risk." She names the campaign "Win-Back June." She chooses Email + SMS channels.
5. **AI Message Generation** — She clicks "Generate Copy." Gemini produces three variants per channel, personalized with first name and last-order product reference. Maya edits one variant to match brand voice and hits "Approve."
6. **Dispatch** — The campaign is enqueued in BullMQ. The Channel Service fans out to SendGrid (email) and Twilio (SMS) with retry logic.
7. **Tracking** — Callback webhooks from SendGrid and Twilio update message status (delivered, opened, clicked, bounced) in real time via the Callback Tracking system.
8. **Analysis** — 48 hours later, Maya opens the Analytics Dashboard. She sees 34% open rate, 8.2% click rate, and $12,400 attributed revenue from the campaign cohort.

### Journey 2: Multi-Store Data Hygiene (Raj)

1. **Connection** — Raj generates API keys for Store A (Shopify), Store B (WooCommerce), and Store C (custom storefront). He configures webhook endpoints in each platform pointing to the CRM ingestion API.
2. **Real-Time Sync** — New orders stream in via webhooks. The Order Ingestion service validates payload structure, maps to the unified `Order` schema, and links to existing or newly created `Customer` records.
3. **Conflict Resolution** — A customer who shopped on Store A and Store B is identified by email hash match. The system merges profiles, summing total LTV across stores.
4. **Monitoring** — Raj checks the ingestion dashboard. He sees 99.2% success rate, 47 failed webhooks in the DLQ (dead-letter queue), and a spike in malformed phone numbers from Store C. He fixes the regex in Store C's payload and replays the DLQ.
5. **Handoff** — Confident the data is clean, Raj notifies Maya that new segments are available.

### Journey 3: Infrastructure Evaluation (Alex)

1. **Discovery** — Alex clones the open-source CRM repo or pulls the managed Docker Compose file.
2. **Provisioning** — He runs `docker compose up`. PostgreSQL, Redis, and the Express API boot locally.
3. **Schema Review** — Alex opens `schema.prisma`. He sees a normalized entity model (Customer, Order, Campaign, Message, Audience, Event) with proper indexes, foreign keys, and JSONB fields for extensibility.
4. **Extensibility Test** — Alex adds a custom `loyalty_tier` enum to the `Customer` model, runs `prisma migrate dev`, and confirms the Next.js frontend auto-generates the correct TypeScript types via the shared type package.
5. **Load Test** — He scripts 100,000 customer ingestion jobs via the BullMQ producer endpoint. Redis streams queue depths in real time. Workers scale horizontally by increasing `WORKER_REPLICAS`.
6. **Decision** — Satisfied that the architecture will survive Series A traffic, Alex greenlights the CRM as the primary customer-data platform.

## Functional Requirements

### FR1: Customer Ingestion

#### Description
The Customer Ingestion module is the primary entry point for shopper identity data into the CRM. It must support multiple ingestion modalities — bulk CSV upload, REST API push, and inbound webhooks — while enforcing data quality through validation, normalization, and deduplication. The module treats data ingestion as an async job pipeline rather than synchronous request handling, because bulk imports of 100K+ records should not block the API or risk gateway timeouts.

*Engineering rationale:* We chose async job processing over synchronous batch inserts because our target users will routinely upload CSVs with tens of thousands of rows. A synchronous approach would require either unreasonably high API timeouts or brittle chunked upload logic. BullMQ gives us retries, DLQ management, and horizontal worker scaling out of the box.

#### User Stories
- **US-1.1** — As Raj, I want to upload a CSV of customers so that Maya can use them for campaigns.
- **US-1.2** — As Alex, I want to push customer data via a REST API so that my headless storefront can sync in real time.
- **US-1.3** — As Raj, I want webhook-based ingestion from Shopify so that new signups appear in the CRM within seconds.
- **US-1.4** — As Maya, I want duplicate records automatically merged so that I don't message the same person twice.
- **US-1.5** — As Raj, I want malformed records routed to a DLQ with a reason so that I can fix and replay them.

#### Acceptance Criteria
- `AC-1.1` The system accepts CSV uploads up to 50 MB via a signed URL pattern (frontend → API → pre-signed S3/local store → worker).
- `AC-1.2` The REST API accepts a `POST /api/v1/customers/bulk` endpoint with a max payload of 10,000 records per request.
- `AC-1.3` Webhook ingestion supports Shopify `customers/create` and `customers/update` events out of the box.
- `AC-1.4` Deduplication is based on an email hash (SHA-256) match, with an optional phone-number fallback for records without emails.
- `AC-1.5` Validation rules: email must pass RFC 5322 regex; phone must conform to E.164 after normalization; `first_name` and `last_name` are truncated at 100 chars.
- `AC-1.6` Ingestion jobs report progress via Server-Sent Events (SSE) or WebSocket to the frontend so users see "Processing 12,400 / 50,000" without polling.

#### Technical Notes
- Use Prisma `$transaction` with `skipDuplicates: false` (we handle dedup in application logic to support merge strategies).
- Index `email_hash` (unique) and `phone_normalized` (unique, partial where email is null) for O(1) dedup lookups.
- Store the raw ingestion payload in a `CustomerImportJob` table with `status`, `totalRecords`, `processedRecords`, `failedRecords`, and `errors[]` JSONB column.

---

### FR2: Order Ingestion

#### Description
Order data transforms customer records from static identities into dynamic, monetizable profiles. This module ingests order events, links them to existing customers, normalizes line items, and recomputes customer-level aggregates (LTV, AOV, recency). Order ingestion must be idempotent — replaying the same webhook twice must not double-count revenue.

*Engineering trade-off:* We chose eventual consistency over strict ACID for aggregate recomputation. When a high-volume store sends 1,000 orders/minute, locking the `Customer` row to update `totalLTV` would create a hotspot. Instead, we write the order, enqueue an aggregate-recompute job (BullMQ), and accept a <5-second delay before customer-level metrics reflect the new order.

#### User Stories
- **US-2.1** — As Raj, I want order webhooks from Shopify to auto-create or update customer profiles so that Maya's segments stay current.
- **US-2.2** — As Raj, I want refund and cancellation events to decrement customer LTV so that marketing does not target refunded customers as high-value.
- **US-2.3** — As Alex, I want an API endpoint to push batch orders from a custom warehouse system.
- **US-2.4** — As Maya, I want to see a customer's last 10 orders on their profile page.

#### Acceptance Criteria
- `AC-2.1` The system supports `orders/create`, `orders/paid`, `orders/cancelled`, and `orders/refunded` Shopify webhooks.
- `AC-2.2` Idempotency is enforced via `orderId` (external platform ID) + `source` composite unique constraint.
- `AC-2.3` Order line items are stored as normalized JSONB in the `Order` table (schema: `{productId, sku, name, qty, unitPrice, total}`) but remain queryable via Prisma's JSON filtering.
- `AC-2.4` Refunds trigger a `customer.aggregate.recompute` BullMQ job that updates `totalLTV`, `orderCount`, and `averageOrderValue`.
- `AC-2.5` API endpoint `POST /api/v1/orders/bulk` accepts up to 5,000 orders per request with the same async job semantics as customer ingestion.

#### Technical Notes
- Foreign key from `Order` → `Customer` is nullable to support guest-checkout scenarios, but a `guestEmail` field enables retroactive linking if the customer later creates an account.
- Maintain a materialized view or computed-column strategy for `Customer.totalLTV` depending on read vs. write load; revisit after 1M customer threshold.

---

### FR3: AI Audience Segmentation

#### Description
This is the first AI-native pillar of the CRM. Instead of forcing marketers to build SQL-like rule sets, the system uses Gemini API to analyze customer behavior and suggest semantically meaningful segments. Users can also type natural-language queries ("customers who bought sneakers in the last 30 days but haven't opened an email in 14 days") and have them translated into Prisma queries.

*Engineering rationale:* We are not building an NL-to-SQL engine from scratch. We use Gemini with a carefully crafted system prompt that includes our Prisma schema, common query patterns, and safety constraints. The LLM generates a JSON filter object that our application layer translates into a type-safe Prisma `where` clause. This avoids prompt-injection SQL attacks by never executing raw LLM output against the database.

#### User Stories
- **US-3.1** — As Maya, I want the AI to suggest segments automatically so that I don't have to guess which cohorts are valuable.
- **US-3.2** — As Maya, I want to type a plain-English description of my target audience and have it converted to a segment.
- **US-3.3** — As Maya, I want to see the estimated audience size before saving a segment.
- **US-3.4** — As Alex, I want fine-grained audit logs of every AI-generated query so that I can debug segmentation logic.

#### Acceptance Criteria
- `AC-3.1` The "Auto-Segments" feature runs nightly via BullMQ cron job, producing up to 5 recommended segments per user account based on RFM analysis.
- `AC-3.2` Natural-language segmentation tolerates 85% of common marketing phrasing (benchmarked against a test set of 50 queries) without human correction.
- `AC-3.3` LLM output is validated against a Zod schema before query execution. Invalid outputs trigger a fallback to keyword-based heuristic search and log the failure for prompt-engineering review.
- `AC-3.4` Segment definitions are versioned. Editing a segment creates a new version so existing campaigns continue to reference the snapshot at launch time.
- `AC-3.5` Estimated audience counts are computed via `SELECT COUNT(*)` with a 10-second timeout; if exceeded, the UI shows ">100,000" rather than hanging.

#### Technical Notes
- System prompt for Gemini must include: Prisma schema (truncated to relevant models), sample correct outputs, and explicit "do not generate raw SQL" instructions.
- Cache segment counts in Redis with a 5-minute TTL to prevent repeated expensive counts during segment exploration.
- Use Prisma's `jsonProtocol` to log the exact generated queries in `SegmentQueryLog` for audit and debugging.

---

### FR4: Campaign Creation

#### Description
Campaigns are the unit of orchestration that connects an audience, a set of channels, a message, and a schedule. The Campaign Creation module provides a wizard-style UI for configuring these elements, with real-time previews and send-time optimization. Campaigns can be scheduled immediately, batched for off-peak hours, or set as recurring (e.g., weekly "Abandoned Cart" reminders).

*Engineering trade-off:* Campaign messages are not sent directly by the campaign service. Instead, the campaign service enqueues a `campaign.dispatch` BullMQ job, which in turn fans out to per-message jobs. This indirection adds latency (seconds, not minutes) but prevents a single massive campaign from exhausting the Node.js event loop or overwhelming a downstream email provider with an unthrottled burst.

#### User Stories
- **US-4.1** — As Maya, I want to create a campaign from a saved audience in under 3 clicks.
- **US-4.2** — As Maya, I want to choose Email and SMS channels for a single campaign so that I can reach shoppers on their preferred medium.
- **US-4.3** — As Maya, I want to send a test message to myself before launching to 50,000 people.
- **US-4.4** — As Raj, I want to schedule campaigns during business hours in the recipient's timezone.
- **US-4.5** — As Maya, I want to pause and resume a live campaign.

#### Acceptance Criteria
- `AC-4.1` Campaign creation wizard: Step 1 (Audience), Step 2 (Channels), Step 3 (Message), Step 4 (Schedule & Review).
- `AC-4.2` Supported channels at MVP: Email, SMS. Extensible to WhatsApp and Push via the Channel Service.
- `AC-4.3` Test sends bypass the campaign queue and hit the Channel Service directly, returning success/failure within 5 seconds.
- `AC-4.4` Scheduling supports: immediate, specific datetime, and recurring (daily/weekly). Timezone is derived from the customer's `timezone` field or falls back to account default.
- `AC-4.5` Pausing a campaign sets all queued per-message jobs to a delayed state; resuming re-enqueues them. A `CampaignStatus` enum tracks: `DRAFT`, `SCHEDULED`, `SENDING`, `PAUSED`, `COMPLETED`, `CANCELLED`.

#### Technical Notes
- Campaign dispatch produces one BullMQ job per message, not one job per campaign. A campaign to 50,000 people = 50,000 jobs. This is intentional — BullMQ handles millions of jobs gracefully, and per-message granularity gives us retry, tracking, and cancellation at the message level.
- Use Redis sorted sets for scheduled campaigns: the dispatcher polls (or uses BullMQ delayed jobs) and enqueues messages when the trigger time arrives.

---

### FR5: AI Message Generation

#### Description
The second AI-native pillar. Given a segment, a channel, and an optional tone/prompt, Gemini generates message copy tailored to the recipient. The system produces multiple variants for A/B testing and supports "brand voice" training via a short configuration prompt that the user (or Alex) uploads once per account.

*Engineering rationale:* We do not store generated messages indefinitely. Instead, we generate at dispatch time (JIT) using the campaign's template and the recipient's profile data. This reduces storage by orders of magnitude and allows the same campaign to generate different copy if relaunched later with an updated brand voice. The trade-off is higher per-message latency (~200 ms vs. 5 ms for static templates), but since we already accept async dispatch, the user never feels this.

#### User Stories
- **US-5.1** — As Maya, I want the AI to write email subject lines and body copy for my campaign.
- **US-5.2** — As Maya, I want 3 variants per message so that I can A/B test.
- **US-5.3** — As Alex, I want to configure a "brand voice" prompt once so that all AI-generated copy stays on-brand.
- **US-5.4** — As Maya, I want to edit AI-generated copy before approving it.

#### Acceptance Criteria
- `AC-5.1` Message generation accepts context: recipient name, last order product, total LTV, segment name, and brand voice prompt.
- `AC-5.2` Gemini API call is wrapped in a timeout of 10 seconds with a circuit breaker pattern. If generation fails, the campaign falls back to a static default template defined by the account.
- `AC-5.3` Generated messages are rendered via Handlebars-like templating (`{{firstName}}`, `{{lastOrderProduct}}`) so that variables are injected post-generation, ensuring the LLM focuses on creative copy rather than remembering every data field.
- `AC-5.4` The UI surfaces a diff between raw AI output and Maya's edits for audit purposes.
- `AC-5.5` SMS generation respects a 160-character limit (single segment) or 306-character limit (two segments) based on user preference, with a hard truncate and ellipsis warning.

#### Technical Notes
- Cache brand voice prompt per `accountId` in Redis (TTL 1 hour) to avoid repeated DB lookups during bulk generation.
- Implement a generation throttle: max 10 concurrent Gemini requests per account to prevent quota exhaustion and API rate-limit errors.
- Store `MessageTemplate` (approved) and `MessageGenerationLog` (raw AI output, edit diff, latency) for audit.

---

### FR6: Separate Channel Service

#### Description
The Channel Service is a decoupled microservice (or at a minimum, a bounded module within the monorepo) responsible for the actual transmission of messages via third-party providers. It exposes a uniform internal API so that the campaign service is agnostic to whether a message is an email, SMS, or future WhatsApp message. This separation is deliberate — channel provider credentials, retry logic, and compliance (e.g., opt-out handling) should be isolated from core campaign logic.

*Engineering rationale:* We are not building a pure microservices architecture at MVP (too much operational overhead for a 3-engineer team), but we are enforcing a *service boundary* at the code level. The Channel Service lives in its own package with its own DB schema and can be extracted to a standalone container if traffic demands it. This is the "monolith-first, microservices-later" pattern that Martin Fowler advocates — but with explicit seams.

#### User Stories
- **US-6.1** — As Alex, I want to swap SendGrid for AWS SES by changing a config flag, not by rewriting campaign logic.
- **US-6.2** — As Raj, I want to see the delivery status of every message in a unified format regardless of channel.
- **US-6.3** — As Alex, I want the Channel Service to handle provider rate limits gracefully so that my SendGrid account doesn't get suspended.
- **US-6.4** — As Maya, I want to add a new SMS provider (e.g., MessageBird) without waiting for a sprint.

#### Acceptance Criteria
- `AC-6.1` The Channel Service exposes a single internal endpoint: `POST /internal/channel/send` with payload `{channel: 'EMAIL' | 'SMS', to, body, subject?, providerConfigId, campaignId, messageId}`.
- `AC-6.2` Provider implementations are adapter-pattern classes: `EmailProvider`, `SmsProvider`. Each implements `send(message): Promise<DeliveryReceipt>`.
- `AC-6.3` Rate limiting is provider-aware: SendGrid (100 req/s), Twilio (default 100 req/s but adjustable), etc. Use BullMQ concurrency limits per provider queue.
- `AC-6.4` Out-of-the-box MVP providers: SendGrid (email) and Twilio (SMS). Additional providers require only a new adapter class + env vars + DB record in `ChannelProvider` table.
- `AC-6.5` Opt-out handling is provider-specific but normalized: SendGrid unsubscribes write to a suppression group; Twilio STOP commands trigger a webhook to the CRM that updates `Customer.emailOptOut` or `Customer.smsOptOut`.

#### Technical Notes
- The Channel Service has its own Prisma schema or schema subset (`ChannelProvider`, `ChannelMessage`, `DeliveryReceipt`).
- Use a shared TypeScript package for the internal API contract to guarantee type safety between Campaign Service and Channel Service.
- Retry policy: exponential backoff with jitter, max 3 retries for 5xx errors, 0 retries for 4xx errors (they're permanent).

---

### FR7: Callback-Based Communication Tracking

#### Description
Every message sent through the Channel Service generates lifecycle events: queued, sent, delivered, opened, clicked, bounced, complained (spam report), unsubscribed, and failed. These events are captured via provider webhooks (callbacks) and stored as a time-ordered event stream in the CRM. This event stream powers the analytics dashboard and enables real-time campaign health monitoring.

*Engineering rationale:* We chose an event-stream model over updating a `Message.status` column in place because status changes are temporal facts, not attributes. A message can bounce, then be resent, then be delivered — a single status field destroys that history. We store every callback event as an immutable row in `MessageEvent`, which supports full attribution analysis and debugging.

#### User Stories
- **US-7.1** — As Maya, I want to see open and click rates for my campaign in real time.
- **US-7.2** — As Raj, I want to know which email addresses bounced so that I can clean the list.
- **US-7.3** — As Alex, I want webhook endpoints with HMAC signature verification so that malicious actors cannot spoof delivery events.
- **US-7.4** — As Maya, I want an alert if bounce rate exceeds 5% so that I can pause the campaign immediately.

#### Acceptance Criteria
- `AC-7.1` Webhook endpoints: `POST /webhooks/sendgrid` and `POST /webhooks/twilio`. Each verifies HMAC-SHA256 signature against a configured secret.
- `AC-7.2` Every callback is parsed into a canonical `MessageEvent` schema: `{messageId, eventType, timestamp, metadata?, rawPayload?}`. The `rawPayload` JSONB preserves the original provider event for debugging.
- `AC-7.3` Event types: `QUEUED`, `SENT`, `DELIVERED`, `OPENED`, `CLICKED`, `BOUNCED`, `COMPLAINED`, `UNSUBSCRIBED`, `FAILED`.
- `AC-7.4` The CRM exposes a `GET /api/v1/campaigns/:id/events` SSE endpoint so the dashboard sees live open/click deltas without polling.
- `AC-7.5` Bounce rate alerting is computed via a sliding window (last 1,000 messages or last 15 minutes, whichever is shorter). If bounce rate > 5%, enqueue an alert job that emails the account owner and shows a banner in the UI.

#### Technical Notes
- Webhook handlers must return 200 within 3 seconds regardless of internal processing time. Heavy work (event parsing, aggregate updates) is offloaded to a BullMQ job.
- Store webhook `MessageEvent` records with `createdAt` defaulting to `now()` but overridden by provider timestamp when available for accuracy.
- Idempotency key for webhooks: `{providerMessageId}:{eventType}:{timestamp}` composite unique constraint prevents duplicate event rows on provider retries.

---

### FR8: Analytics Dashboard

#### Description
The Analytics Dashboard provides a unified, real-time view of campaign performance and customer behavior. It is not a BI tool — it is an operational dashboard designed for quick decision-making. The senior staff engineer posture here is pragmatism over perfection: we aggregate data in application code for the MVP and graduate to materialized views or ClickHouse only when query latency becomes unacceptable.

*Engineering trade-off:* We intentionally denormalize campaign-level aggregates (`CampaignStats` table with `sentCount`, `deliveredCount`, `openCount`, `clickCount`, ` bounceCount`, `revenueAttributed`) and update them incrementally via callback events. This is technically impure but practically necessary: a `COUNT(*)` over 50 million `MessageEvent` rows for every dashboard load is not viable at MVP scale.

#### User Stories
- **US-8.1** — As Maya, I want a campaign detail view showing sent, delivered, opened, clicked, and revenue in one place.
- **US-8.2** — As Maya, I want to compare two campaigns side-by-side to learn what resonates.
- **US-8.3** — As Raj, I want a system health view: jobs in queue, failed jobs, ingestion rates.
- **US-8.4** — As Maya, I want revenue attributed to a campaign based on orders placed within 7 days of a click.

#### Acceptance Criteria
- `AC-8.1` Dashboard data refreshes every 30 seconds via polling (SSE is used for live campaign tracking, not for aggregate charts, to reduce connection overhead).
- `AC-8.2` Campaign comparison supports up to 4 campaigns with normalized metrics (rates, not absolute counts) to account for different audience sizes.
- `AC-8.3` Revenue attribution uses a 7-day click-through window: if Customer X clicked the campaign and placed an order within 7 days, the order total is attributed. If multiple campaigns are clicked, last-click wins.
- `AC-8.4` The system health view shows: BullMQ queue depth per queue, worker count, 1-hour ingestion throughput, and DLQ size.
- `AC-8.5` All dashboard queries must return within 2 seconds for accounts with <1M customers. If slower, a caching layer (Redis) is activated for 60-second TTL aggregates.

#### Technical Notes
- Denormalized `CampaignStats` table is updated by `MessageEvent` handlers via Prisma atomic increments: `prisma.campaignStats.update({ where: { campaignId }, data: { openCount: { increment: 1 } } })`.
- For revenue attribution, maintain a `CampaignAttribution` junction table linking `Order.id` → `Campaign.id` with `attributedAt` and `windowDays`.
- The dashboard frontend uses Next.js 15 Server Components for aggregate queries (reduces client-side JS) and React Client Components only for real-time event streams.

## Non-Functional Requirements

### NFR-1: Performance

| Metric | Target | Measurement Method |
|---|---|---|
| API p50 latency | < 50 ms | Express middleware with `response-time` + Prometheus |
| API p99 latency | < 300 ms | Same as above |
| Dashboard initial load | < 2 s | Next.js Server Components + `performance.mark` |
| Campaign dispatch throughput | 5,000 messages/minute | BullMQ completed-jobs counter / 60 |
| Segment count query timeout | < 10 s | Prisma `query` event logging |

*Engineering note:* These targets assume a single-node PostgreSQL + single Redis instance on a managed service (e.g., AWS RDS `db.t3.medium`, ElastiCache `cache.t3.micro`). If we exceed 1M customers before graduation to a larger instance, we will introduce read replicas and connection pooling (PgBouncer) rather than prematurely over-provisioning.

### NFR-2: Scalability

- **Customer Data:** Support 1M customer records in the MVP schema without migration. Beyond 1M, shard by `accountId` or introduce TimescaleDB for event data.
- **Message Volume:** Support 1M messages/month sustained throughput (~23/minute average, 5,000/minute burst). BullMQ handles burst via Redis pipelining and backpressure.
- **Concurrent Users:** Support 50 simultaneous admin users per account without degraded query performance. Achieved via Prisma connection pooling and Redis caching for dashboard aggregates.

### NFR-3: Reliability

- **Uptime Target:** 99.9% during business hours (08:00–20:00 UTC) for the campaign dispatch pipeline. Scheduled maintenance outside this window.
- **Retry Policy:** Exponential backoff with jitter for transient failures (5xx, network timeouts). Max 3 retries for message dispatch, 5 retries for webhook ingestion.
- **Dead Letter Queue (DLQ):** Failed ingestion and dispatch jobs are routed to BullMQ DLQ with full payload, error trace, and timestamp. DLQ must support manual replay via admin API.
- **Data Durability:** PostgreSQL WAL archiving + daily automated snapshots (managed by RDS or equivalent). RPO < 24 hours for MVP; < 1 hour for production.

### NFR-4: Security

- **Authentication:** Passwordless magic-link login for the web app. API keys for programmatic access (Store A, Store B integrations). JWT access tokens with 15-minute expiry, refresh tokens with 7-day expiry stored in `httpOnly` cookies.
- **Authorization:** RBAC at MVP: `ADMIN` (full access), `MARKETING` (campaigns, analytics, no settings), `OPERATIONS` (ingestion, customer data, no campaigns).
- **Data Encryption:** TLS 1.3 in transit. AES-256-GCM at rest for PostgreSQL (managed by cloud provider). API keys are hashed with bcrypt before storage.
- **PII Handling:** Email and phone numbers are stored unencrypted in PostgreSQL for querying and segmenting. If SOC 2 or GDPR Article 32 becomes a requirement, we will introduce application-level encryption via Prisma field encryption before the data hits the disk.
- **Input Validation:** All API inputs validated via Zod schemas before reaching controllers. File uploads (CSV) scanned for size and MIME type; max 50 MB.

### NFR-5: Compliance

- **CAN-SPAM (US):** Every marketing email must include a physical mailing address and a functional unsubscribe link. Unsubscribes honored within 72 hours. `EmailProvider` adapters enforce template injection of unsubscribe footers.
- **GDPR (EU):** Right to erasure supported via `DELETE /api/v1/customers/:id` which hard-deletes PII but retains anonymized aggregate event data for analytics. Right to data portability supported via `GET /api/v1/customers/export` (JSON/CSV).
- **TCPA (US SMS):** SMS campaigns only send to customers with explicit opt-in (`smsOptIn: true`). STOP replies trigger immediate opt-out. Twilio webhooks handle STOP/HELP/START commands.

### NFR-6: Observability

- **Logging:** Structured JSON logs via Pino. Log levels: `ERROR` for 5xx and unhandled exceptions, `WARN` for retries and DLQ insertions, `INFO` for business events (campaign launched, ingestion completed), `DEBUG` for dev only.
- **Metrics:** Prometheus + Grafana for system metrics (CPU, memory, DB connections, Redis memory, queue depths). Business metrics: `messages_sent_total`, `messages_failed_total`, `ingestion_rows_processed`, `gemini_latency_seconds`.
- **Tracing:** OpenTelemetry with Jaeger or Datadog for distributed traces across Campaign Service → Channel Service → Provider API.

---

## API Requirements

### Design Principles

1. **REST over HTTP/1.1** (HTTP/2 where supported by ingress). No GraphQL at MVP — the query flexibility is not worth the caching complexity and N+1 risk for a small team.
2. **JSON everywhere.** Dates are ISO-8601 strings (`2026-06-14T10:00:00Z`). Enums are uppercase strings. Nulls are explicit (`null`), not omitted fields.
3. **Resource-oriented URLs.** Plural nouns: `/api/v1/customers`, `/api/v1/campaigns`. Actions use HTTP verbs: `POST` (create), `GET` (read), `PATCH` (update), `DELETE` (remove).
4. **Consistent envelope.** All responses wrap in `{ data: T, meta?: PaginationMeta, error?: ApiError }`. No raw arrays at the top level.

### Authentication

- **Web sessions:** Magic link → `POST /api/v1/auth/magic-link` sends email with JWT-signed token. Token is redeemed via `POST /api/v1/auth/verify` which sets `accessToken` and `refreshToken` cookies.
- **API keys:** `X-Api-Key: <key>` header. Keys are scoped per-account and per-resource (`read:customers`, `write:campaigns`). Managed in Settings → API Keys UI.

### Rate Limiting

| Tier | Requests / Minute | Burst |
|---|---|---|
| Web UI (cookie auth) | 120 | 20 |
| API Key (standard) | 1,000 | 100 |
| API Key (webhook ingestion) | 10,000 | 500 |

Implementation: Redis-backed token bucket via `express-rate-limit` + `rate-limit-redis`. Webhook endpoints exempt from standard rate limits but subject to 10K/min to prevent DDoS.

### Pagination

- Cursor-based pagination for all list endpoints (`GET /api/v1/customers`, `GET /api/v1/campaigns`).
- Query params: `?cursor=<base64>&limit=20` (max 100).
- Response meta: `{ hasNextPage: boolean, nextCursor?: string, totalCount?: number }`.
- `totalCount` is omitted for unbounded collections (>100K rows) to avoid `COUNT(*)` penalties.

### Versioning

- URL path versioning: `/api/v1/...`. 
- Non-breaking changes increment the API behavior without version bump (e.g., adding a new optional field). Breaking changes (removed fields, renamed routes) require `/api/v2/...`.

### Error Handling

Standard HTTP status codes with structured error body:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid email format",
    "details": [
      { "field": "email", "issue": "must be a valid email address" }
    ],
    "requestId": "req_019ec5c8_abc123"
  }
}
```

Common codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500).

### Key Endpoints

#### Customers
- `POST /api/v1/customers` — Create single customer
- `POST /api/v1/customers/bulk` — Bulk ingestion (async job)
- `GET /api/v1/customers` — List with cursor pagination
- `GET /api/v1/customers/:id` — Get single customer with orders
- `PATCH /api/v1/customers/:id` — Update customer
- `DELETE /api/v1/customers/:id` — Hard delete (GDPR)
- `POST /api/v1/customers/import` — CSV upload (returns signed URL)

#### Orders
- `POST /api/v1/orders` — Create single order
- `POST /api/v1/orders/bulk` — Bulk ingestion (async job)
- `GET /api/v1/orders` — List orders
- `GET /api/v1/orders/:id` — Get order details

#### Campaigns
- `POST /api/v1/campaigns` — Create campaign
- `GET /api/v1/campaigns` — List campaigns
- `GET /api/v1/campaigns/:id` — Get campaign with stats
- `PATCH /api/v1/campaigns/:id` — Update draft campaign
- `POST /api/v1/campaigns/:id/launch` — Launch campaign
- `POST /api/v1/campaigns/:id/pause` — Pause sending
- `POST /api/v1/campaigns/:id/resume` — Resume sending
- `GET /api/v1/campaigns/:id/events` — SSE stream of live events

#### Audiences / Segments
- `POST /api/v1/audiences` — Create segment (rule-based or AI-generated)
- `GET /api/v1/audiences` — List segments
- `GET /api/v1/audiences/:id` — Get segment with estimated count
- `POST /api/v1/audiences/:id/generate` — Trigger AI segment generation

#### Messages
- `POST /api/v1/campaigns/:id/messages/generate` — Generate AI copy for campaign
- `POST /api/v1/messages/test` — Send test message to a single recipient

#### Analytics
- `GET /api/v1/analytics/campaigns/:id` — Campaign performance aggregate
- `GET /api/v1/analytics/dashboard` — System health + top-level KPIs

#### Webhooks (Provider Callbacks)
- `POST /webhooks/sendgrid` — SendGrid event webhooks
- `POST /webhooks/twilio` — Twilio status callbacks / SMS commands

### Webhook Contract

- Providers must be configured with CRM-hosted webhook URLs.
- Webhooks must return HTTP 200 within 3 seconds. Asynchronous processing is offloaded to BullMQ.
- Webhook payloads are stored in raw form (`MessageEvent.rawPayload`) for 30 days before deletion.

---

## Technical Architecture

### Stack Overview

| Layer | Technology | Purpose | Rationale |
|---|---|---|---|
| **Frontend** | Next.js 15 (App Router) | SSR / Server Components, dashboard UI | Next.js 15 brings partial prerendering, stable Server Components, and the `unstable_cache` API — ideal for a data-heavy dashboard where we want to minimize client JS. |
| **Language** | TypeScript 5.4 | Type safety across full stack | Strict mode, path aliases, shared types package. No JavaScript files in the repo except build configs. |
| **Backend API** | Express.js 4.x (planned 5.x when stable) | REST API, webhook handlers, job producers | Express is boring, boring is good. We know its middleware ecosystem, performance characteristics, and failure modes. We will migrate to 5.x when it exits RC and our critical middleware supports it. |
| **Database** | PostgreSQL 16 | Relational data, ACID transactions, JSONB flexibility | Postgres is the default choice for 2026. JSONB handles our line-item and event-metadata needs without sacrificing relational integrity. We will consider Citus or Yugabyte only if we exceed 10M customers. |
| **ORM** | Prisma 5.x | Type-safe queries, migrations, schema management | Prisma's type generation is unmatched. The DX trade-off is runtime overhead (~10–20% vs. raw queries), but we accept that for safety and velocity. For hot paths (segment counts), we can drop to `$queryRaw` as an optimization later. |
| **Job Queue** | BullMQ 5.x + Redis 7 | Async job processing, scheduling, retries, rate limiting | BullMQ is the industry standard for Node.js queues. We use Redis Streams under the hood, giving us exactly-once semantics, priorities, and delays natively. |
| **Cache** | Redis 7 | Session store, rate limiting, aggregate caching, segment counts | Collocated with BullMQ on the same Redis cluster but using distinct logical databases (DB 0 for cache, DB 1 for queues) to prevent keyspace collision. |
| **AI Engine** | Gemini API (Google Generative AI) | NL-to-segment translation, message generation | We chose Gemini over GPT-4 for three reasons: (1) competitive pricing for high-volume generation, (2) native JSON mode for structured output, (3) strong multilingual performance for global e-commerce. We abstract the provider behind an `AiProvider` interface so swapping to OpenAI or Anthropic is a one-file change. |
| **Email Provider** | SendGrid (primary) / AWS SES (fallback) | Transactional and marketing email | SendGrid for deliverability analytics; SES as cost-optimized fallback if volume scales. |
| **SMS Provider** | Twilio (primary) | SMS dispatch and two-way handling | Twilio's webhook infrastructure and global number coverage are table stakes. |

### High-Level System Diagram

```
┌─────────────────────┐
│   Next.js 15 App    │  ← React Server Components, Server Actions
│   (Frontend)        │
└─────────┬───────────┘
          │ HTTPS / REST / SSE
┌─────────▼───────────┐
│   Express.js API    │  ← Auth, validation, business logic, job producers
│   (Campaign Service)│
└─────────┬───────────┘
          │ Prisma ORM          │ BullMQ Producer
┌─────────▼───────────┐ ┌──────────────┐
│   PostgreSQL 16     │ │   Redis 7    │
│   (Primary DB)      │ │  (Queue +    │
│                     │ │   Cache)     │
└─────────────────────┘ └──────┬───────┘
                               │
                    ┌──────────▼──────────┐
                    │   BullMQ Workers    │
                    │  (Ingestion,        │
                    │   Dispatch,         │
                    │   Aggregate Recompute│
                    │   AI Generation)    │
                    └──────────┬──────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                    │                    │
┌─────────▼────────┐  ┌────────▼────────┐  ┌───────▼────────┐
│  Gemini API      │  │ Channel Service │  │ Webhook        │
│  (AI Generation) │  │ (Email / SMS)   │  │ Handlers       │
└──────────────────┘  └────────┬────────┘  └────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │ SendGrid  /  Twilio │
                    │ (External Providers)│
                    └─────────────────────┘
```

### Data Model (Prisma)

Below is the normalized schema for the MVP. Intentionally denormalized fields (e.g., `CampaignStats`) are called out.

```prisma
model Account {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  customers  Customer[]
  campaigns  Campaign[]
  audiences  Audience[]
  apiKeys    ApiKey[]
}

model Customer {
  id             String   @id @default(uuid())
  accountId      String
  email          String?
  emailHash      String?  @unique  // SHA-256 for dedup
  phone          String?
  phoneNormalized String? @unique
  firstName      String?
  lastName       String?
  timezone       String   @default("UTC")
  emailOptOut    Boolean  @default(false)
  smsOptOut      Boolean  @default(false)
  totalLTV       Decimal  @default(0) @db.Decimal(12, 2)
  orderCount     Int      @default(0)
  averageOrderValue Decimal @default(0) @db.Decimal(12, 2)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  account Account @relation(fields: [accountId], references: [id])
  orders  Order[]
  messages Message[]
  events  MessageEvent[]

  @@index([accountId, createdAt])
  @@index([emailHash])
  @@index([phoneNormalized])
}

model Order {
  id          String   @id @default(uuid())
  accountId   String
  customerId  String?
  externalId  String   // Platform order ID
  source      String   // e.g., "shopify", "woocommerce"
  status      String   // "pending", "paid", "shipped", "cancelled", "refunded"
  total       Decimal  @db.Decimal(12, 2)
  currency    String   @default("USD")
  lineItems   Json     // { productId, sku, name, qty, unitPrice, total }[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  account  Account  @relation(fields: [accountId], references: [id])
  customer Customer? @relation(fields: [customerId], references: [id])

  @@unique([externalId, source])
  @@index([accountId, customerId])
  @@index([createdAt])
}

model Audience {
  id          String   @id @default(uuid())
  accountId   String
  name        String
  description String?
  definition  Json     // { type: "ai" | "rule", query: string | object }
  version     Int      @default(1)
  estimatedCount Int?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  account Account @relation(fields: [accountId], references: [id])
  campaigns Campaign[]
}

model Campaign {
  id          String   @id @default(uuid())
  accountId   String
  audienceId  String
  name        String
  status      String   // "DRAFT", "SCHEDULED", "SENDING", "PAUSED", "COMPLETED", "CANCELLED"
  channels    String[] // ["EMAIL", "SMS"]
  scheduledAt DateTime?
  completedAt DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  account  Account  @relation(fields: [accountId], references: [id])
  audience Audience @relation(fields: [audienceId], references: [id])
  messages Message[]
  stats    CampaignStats?

  @@index([accountId, status])
  @@index([scheduledAt])
}

model Message {
  id          String   @id @default(uuid())
  accountId   String
  campaignId  String
  customerId  String
  channel     String   // "EMAIL" | "SMS"
  subject     String?
  body        String
  provider    String   // "sendgrid" | "twilio"
  providerMessageId String?
  status      String   @default("QUEUED") // "QUEUED", "SENT", "DELIVERED", "OPENED", "CLICKED", "BOUNCED", "FAILED"
  sentAt      DateTime?
  createdAt   DateTime @default(now())

  campaign Campaign @relation(fields: [campaignId], references: [id])
  customer Customer @relation(fields: [customerId], references: [id])
  events   MessageEvent[]

  @@index([campaignId, status])
  @@index([customerId, createdAt])
}

model MessageEvent {
  id          String   @id @default(uuid())
  messageId   String
  customerId  String
  eventType   String   // "QUEUED", "SENT", "DELIVERED", "OPENED", "CLICKED", "BOUNCED", "COMPLAINED", "UNSUBSCRIBED", "FAILED"
  timestamp   DateTime @default(now())
  metadata    Json?    // { ip, userAgent, linkUrl }
  rawPayload  Json     // Provider-specific event blob

  message  Message  @relation(fields: [messageId], references: [id])
  customer Customer @relation(fields: [customerId], references: [id])

  @@unique([messageId, eventType, timestamp])
  @@index([messageId, eventType])
  @@index([customerId, eventType, timestamp])
}

model CampaignStats {
  id           String @id @default(uuid())
  campaignId   String @unique
  sentCount    Int    @default(0)
  deliveredCount Int  @default(0)
  openCount    Int    @default(0)
  clickCount   Int    @default(0)
  bounceCount  Int    @default(0)
  failedCount  Int    @default(0)
  revenueAttributed Decimal @default(0) @db.Decimal(12, 2)

  campaign Campaign @relation(fields: [campaignId], references: [id])
}

model ApiKey {
  id      String @id @default(uuid())
  accountId String
  name    String
  keyHash String @unique
  scopes  String[] // ["read:customers", "write:campaigns"]
  lastUsedAt DateTime?
  createdAt DateTime @default(now())

  account Account @relation(fields: [accountId], references: [id])
}

// Service-boundary models (Channel Service)
model ChannelProvider {
  id       String @id @default(uuid())
  accountId String
  name     String // "sendgrid" | "twilio"
  config   Json   // { apiKey, fromEmail, fromPhone }
  isDefault Boolean @default(false)
  createdAt DateTime @default(now())

  @@index([accountId, name])
}

model CustomerImportJob {
  id          String @id @default(uuid())
  accountId   String
  type        String // "customers" | "orders"
  status      String // "PENDING", "PROCESSING", "COMPLETED", "FAILED"
  totalRecords Int   @default(0)
  processedRecords Int @default(0)
  failedRecords Int @default(0)
  errors      Json?  // [{ row, message }]
  createdAt   DateTime @default(now())
  completedAt DateTime?
}
```

### Deployment Model

At MVP, we target a **single-tenant Docker Compose** setup for self-hosting and a **managed multi-tenant Kubernetes** deployment for Xeno's SaaS offering.

**Single-tenant (Docker Compose):**
- `docker compose up` spins up: Next.js frontend (port 3000), Express API (port 4000), PostgreSQL (port 5432), Redis (port 6379).
- Workers run as a separate service (`worker` container) that consumes BullMQ jobs.
- All secrets via `.env` file. No Vault, no IAM — intentionally simple for Alex's use case.

**Multi-tenant (Kubernetes):**
- Frontend: Next.js as a Next.js `standalone` build in a distroless Node.js container. 2 replicas minimum.
- API: Express in a standard Node.js Alpine container. HPA (Horizontal Pod Autoscaler) on CPU > 70%.
- Workers: Separate deployment with `replicas: 3`. BullMQ handles concurrency internally; scaling is primarily for redundancy, not throughput, until we hit worker saturation.
- Database: Managed PostgreSQL (RDS, Cloud SQL, or Crunchy Bridge). Connection pooler (PgBouncer) sidecar if >100 concurrent connections.
- Redis: Managed Redis (ElastiCache, Memorystore, or Upstash).

### Key Trade-Offs & Decisions

1. **Monolith vs. Microservices:** We are building a modular monolith. The Campaign Service and Channel Service share a repo and a database but have distinct Prisma schemas and internal API contracts. This gives us operational simplicity today and service-extraction seams tomorrow.
2. **Next.js App Router vs. Pages Router:** App Router. Server Components reduce client bundle size and let us co-locate data fetching with rendering. The learning curve is steeper, but Next.js 15 has stabilized the router enough that greenfield projects should adopt it.
3. **Prisma vs. Drizzle:** Prisma. Drizzle is lighter and more "SQL-like," but Prisma's migration engine, type generation, and ecosystem maturity outweigh the runtime overhead for a team that values DX and safety.
4. **BullMQ vs. SqS/RabbitMQ:** BullMQ. We are already using Redis for caching and sessions. Adding a second message broker (RabbitMQ) introduces operational complexity and another failure domain. BullMQ gives us 90% of what we need with zero new infrastructure.
5. **Gemini vs. OpenAI:** Gemini. Price-performance for batch generation tasks is favorable, and JSON mode is reliable. We remain provider-agnostic at the code level.
6. **Denormalized CampaignStats:** We maintain `CampaignStats` as a separate table updated incrementally rather than computing aggregates on every dashboard load. This introduces a small risk of drift (if an event is missed), but we mitigate via idempotency keys and periodic reconciliation jobs.

## AI-Native Workflow

### Philosophy: AI as Infrastructure, Not Interface

At Xeno, being "AI-native" does not mean slapping a chatbot on top of a traditional CRM. It means that the Gemini API is a first-class dependency of the system — as critical as PostgreSQL or Redis — and that AI capabilities are woven into the core workflow where they create 10x leverage, not 1.1x novelty.

There are exactly **two AI-native workflows** in the MVP:
1. **Audience Segmentation** — translating behavioral patterns and natural language into queryable cohorts.
2. **Message Generation** — producing personalized, channel-optimized copy at scale.

Everything else is deterministic business logic. We are deliberately avoiding the "AI for everything" trap because every LLM call adds latency, cost, and failure surface. If a rule or a SQL query can do the job, we use that.

### Workflow 1: AI Audience Segmentation

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  User Input     │     │  Gemini Prompt   │     │  Validation Layer   │
│  (NL or auto)   │────▶│  (Schema + Rules)│────▶│  (Zod + Heuristics) │
└─────────────────┘     └──────────────────┘     └─────────────────────┘
                                                          │
                              ┌───────────────────────────▼────────────┐
                              │  Valid: Execute Prisma query           │
                              │  Invalid: Fallback + Log + Notify user │
                              └────────────────────────────────────────┘
```

#### Step-by-Step Flow

1. **Context Assembly** — Before calling Gemini, the system assembles a context package containing:
   - A truncated Prisma schema (only `Customer`, `Order`, `Message` models and their fields).
   - A list of permissible operators (`equals`, `gt`, `lt`, `in`, `contains`, `AND`, `OR`).
   - Three examples of correct NL → Prisma JSON translations.
   - An explicit instruction: "Return only valid JSON. Do not generate raw SQL."

2. **Generation** — Gemini receives the context + user prompt. Temperature is set to 0.2 (deterministic) for rule-based queries and 0.7 for creative auto-segment suggestions.

3. **Validation** — The response is parsed and validated against a Zod schema that enforces:
   - All referenced fields must exist in the schema.
   - No raw SQL strings in the output.
   - Query complexity is bounded (max 3 nested AND/OR levels) to prevent pathological queries.

4. **Execution** — Valid queries are executed as Prisma `findMany` with a 10-second timeout. The result set is hashed and cached in Redis for 5 minutes.

5. **Audit** — Every AI query, raw LLM output, validation result, and executed Prisma query is stored in `SegmentQueryLog` for 90 days. This is non-negotiable for debugging hallucinations.

#### System Prompt Template (Simplified)

```
You are an expert database query generator for an e-commerce CRM.
Your job is to translate natural language into a Prisma "where" clause JSON object.

Available models and fields:
- Customer: id, email, phone, firstName, lastName, createdAt, totalLTV, orderCount, averageOrderValue, emailOptOut, smsOptOut
- Order: id, status, total, createdAt, lineItems
- Message: status, createdAt

Rules:
1. Return ONLY a JSON object matching the Prisma where clause shape.
2. Do NOT write SQL.
3. Use DateTime ISO-8601 strings for date comparisons.
4. Use Decimal strings for monetary values.
5. Maximum nesting: 3 levels of AND/OR.

Examples:
User: "customers who spent more than $500"
Output: { "totalLTV": { "gt": "500.00" } }

User: "customers with no orders in 2025"
Output: { "NOT": { "orders": { "some": { "createdAt": { "gte": "2025-01-01T00:00:00Z", "lte": "2025-12-31T23:59:59Z" } } } } }
```

#### Safety Guardrails

- **Prompt Injection Defense:** The user prompt is sanitized to escape XML/HTML tags and truncate at 500 chars. No user input is ever concatenated into raw SQL.
- **Query Cost Limit:** Queries that would scan >100K rows are rejected at the Prisma level with `take: 100000` enforcement.
- **Banned Operations:** No `delete`, `update`, or `raw` operations permitted in the AI workflow. The LLM can only produce `where` clauses for `findMany`.
- **Fallback:** If validation fails, the system returns a keyword search fallback (simple `contains` on email/name) and logs the failure for prompt engineering review.

### Workflow 2: AI Message Generation

```
┌──────────────────┐     ┌─────────────────────┐     ┌──────────────────┐
│  Campaign Context│     │  Gemini Prompt      │     │  Render Engine   │
│  + Recipient Data│────▶│  (Brand Voice +     │────▶│  (Handlebars     │
│  + Brand Voice   │     │   Context Injection)│     │   Variable Sub)  │
└──────────────────┘     └─────────────────────┘     └──────────────────┘
                                                                │
                                                    ┌───────────▼────────┐
                                                    │  A/B Variant Sets  │
                                                    │  (stored in Redis) │
                                                    └────────────────────┘
```

#### Step-by-Step Flow

1. **Context Assembly** — The system gathers:
   - Recipient profile: `firstName`, `lastOrderProduct`, `totalLTV`, `segmentName`.
   - Campaign context: `campaignName`, `segmentDescription`, `channel` (EMAIL/SMS), `goal` (retention, reactivation, upsell).
   - Brand voice: A user-configurable prompt (e.g., "Friendly, casual, emoij-free, speak like a supportive friend") stored per account.

2. **Generation** — Gemini produces the creative copy. For A/B testing, the system requests 3 variants per recipient in a single batch call (reducing API round-trips by 3x).

3. **Template Injection** — Variables are injected post-generation via Handlebars-like substitution (`{{firstName}}`). This separation ensures the LLM focuses on creativity, not data accuracy.

4. **Channel Adaptation** — SMS output is truncated to user-selected segment length with a hard ceiling. Email output supports HTML and plain-text dual-mode.

5. **Approval** — Maya reviews, edits, and approves one variant. The approved template is snapshotted and linked to the campaign. Subsequent edits create a new snapshot.

6. **Dispatch** — At send time, the snapshotted template is rendered per recipient with live data and handed to the Channel Service.

#### Generation Prompt Template (Simplified)

```
You are a senior copywriter for [BRAND_NAME].
Brand voice: [BRAND_VOICE_PROMPT]
Channel: [EMAIL or SMS]
Goal: [CAMPAIGN_GOAL]
Segment: [SEGMENT_DESCRIPTION]

Write a [channel] message for a customer named [firstName] who last bought [lastOrderProduct].

Rules:
- Email: Subject line (max 80 chars) + Body (max 300 words). Use HTML.
- SMS: Single message (max 160 chars for single segment, max 306 for two segments).
- Include exactly one call to action.
- Do not mention discounts unless specified.
- Use the customer's first name naturally; do not force it.

Variants: Generate 3 options labeled A, B, and C.
```

#### Cost & Latency Management

| Metric | Target | Strategy |
|---|---|---|
| Avg generation latency | < 200 ms / message | Batch 10 messages per Gemini call; parallelize across workers |
| Gemini API cost / 1M messages | <$50 | Use Gemini 1.5 Flash for generation; Pro only for complex segmentation |
| Failure rate | < 0.5% | Circuit breaker + fallback to static templates |
| Cache hit rate | > 60% | Cache generated templates per `(accountId, segmentId, campaignId)` for 1 hour |

### AI Observability

- **Cost Tracking:** Every Gemini call logs `inputTokens`, `outputTokens`, `latencyMs`, `modelName`, and `costCents` to `AiGenerationLog`.
- **Quality Tracking:** Weekly human review of 50 random AI-generated segments and 50 messages. Quality score (1–5) is trended over time. If average drops below 3.5, trigger a prompt engineering sprint.
- **Drift Detection:** If the distribution of generated segment sizes changes by >30% week-over-week, alert the team — this may indicate a prompt regression.

---

## Success Metrics

### Product Metrics (The "So What?")

| Metric | Target | Owner | Measurement |
|---|---|---|---|
| Time to First Campaign | < 15 minutes | Maya | In-app timer: first login → campaign launched |
| Segment Accuracy | > 80% | Maya | Quarterly review: % of AI-generated segments that Maya accepts without modification |
| Message Approval Rate | > 75% | Maya | % of AI-generated messages approved without heavy editing |
| Campaign Revenue Attribution | Trackable for 100% of campaigns | Product | `CampaignStats.revenueAttributed` / campaign count |
| Repeat Purchase Rate (CMO KPI) | +15% within 6 months of adoption | CMO | Shopify/external analytics comparing pre- and post-CRM cohorts |
| Data Ingestion Success Rate | > 99% | Raj | `processedRecords / totalRecords` across all ingestion jobs |

### Engineering Metrics (The "How Well?")

| Metric | Target | Owner | Measurement |
|---|---|---|---|
| API Uptime | 99.9% | Platform | Prometheus `up` metric for API pods |
| Mean Time to Recovery (MTTR) | < 30 minutes | SRE | Incident tracking: alert fired → mitigation deployed |
| Deployment Frequency | 2× / week | Engineering | Git tags / CI pipeline completions |
| Test Coverage | > 70% | Engineering | `jest --coverage` on CI |
| P99 API Latency | < 300 ms | Platform | Prometheus `http_request_duration_seconds` |
| DLQ Depth | 0 for >24h | Platform | BullMQ `getFailedCount` |
| Gemini API Latency P99 | < 500 ms | AI/ML | Custom `ai_latency_histogram` metric |

### Anti-Metrics (What We Will NOT Optimize)

- **Raw message volume:** Sending more messages is not success. Sending the *right* message to the *right* person at the *right* time is success. We will not gamify send counts.
- **Feature velocity:** We ship few, stable features over many, broken features. PR count is not a KPI.
- **LLM perplexity or BLEU scores:** We measure business outcomes (revenue, engagement), not academic NLP metrics.

---

## Features Intentionally Excluded

These features are out of scope for the MVP. They are not bad ideas — they are good ideas that would delay launch by 3–6 months. We document them explicitly to prevent scope creep and to signal to stakeholders that we have considered the surface area.

### 1. Visual Email Builder (Drag-and-Drop)
**Why excluded:** Building a responsive, cross-client email WYSIWYG editor is a 6-month project in itself. Marketers can upload HTML or use our AI-generated templates. We will revisit after launch; interim solution is a simple Monaco editor with MJML preview.

### 2. WhatsApp / Push Notifications / In-App Messages
**Why excluded:** Adds channel complexity (WhatsApp Business API approvals, push certificate management, iOS/Android SDKs). Email + SMS cover 90% of shopper reach for our target segment. These channels are architecturally supported via the Channel Service adapter pattern but not implemented at MVP.

### 3. Subscription Billing / Pricing Plans
**Why excluded:** The MVP is either self-hosted (no billing) or sold via direct sales with manual invoicing. A Stripe-based billing portal is a post-Series-A feature.

### 4. Advanced Role-Based Access Control (RBAC)
**Why excluded:** We support three roles (Admin, Marketing, Operations). Fine-grained permissions ("can edit campaigns but not delete them") are overkill for teams of 3–10 people. We will add granular permissions when enterprise accounts (>50 users) request them.

### 5. Machine Learning Beyond LLMs
**Why excluded:** No custom churn-prediction models, no collaborative filtering for product recommendations, no CLV forecasting with XGBoost. Gemini-powered segmentation provides 80% of the value with 5% of the complexity. Dedicated ML models require data science headcount and MLOps infrastructure we do not have.

### 6. Mobile Apps (iOS / Android)
**Why excluded:** The dashboard is web-first and responsive. Native apps would require separate teams, SDKs, and app store approval cycles. The web app works on mobile browsers for emergency monitoring.

### 7. Multi-Language Product Catalog Integration
**Why excluded:** The CRM ingests order data, not product catalog metadata. Category, inventory, and SKU enrichment are handled by the storefront (Shopify, WooCommerce). We will consider catalog sync if marketers request product-image personalization in v2.

### 8. Real-Time Two-Way SMS Conversations
**Why excluded:** Twilio supports inbound SMS, but building a conversational interface (threading, agent handoff, chatbot responses) is a separate product. We capture STOP/START commands for compliance but do not support reply-driven marketing automation at MVP.

### 9. Custom Reporting / SQL Explorer
**Why excluded:** The Analytics Dashboard provides predefined KPIs. A raw SQL explorer is a foot-gun for non-technical users and a security risk. Ad-hoc reporting is deferred to v2; in the meantime, Alex can query the read-replica directly.

### 10. CDP-Style Identity Resolution (Fingerprinting, Cross-Device)
**Why excluded:** We match customers by email and phone. Cross-device tracking via cookies, device graphs, or probabilistic matching requires privacy-consent flows, cookie banners, and a legal review that would add months. This is a post-GDPR-maturity feature.

## MVP Acceptance Criteria

These criteria constitute the definition of "shippable" for the MVP. Each criterion is binary: pass or fail. No partial credit.

### Criterion 1: End-to-End Customer Ingestion
A non-technical user (Maya, with Raj's help for API keys) can upload a 10,000-row customer CSV, have deduplication run automatically, and see the customer count in the dashboard within 5 minutes. Webhook ingestion from a Shopify store must sync new customers within 30 seconds of the Shopify event.

**Verification:** Run a load test with a synthetic 10K-row CSV. Measure wall-clock time from upload to dashboard count update. Configure a Shopify dev store webhook and create a test customer; verify CRM reflects the change within 30s.

### Criterion 2: Order-Aware Customer Profiles
A customer with 3 orders across 2 Shopify stores is represented as a single merged profile with accurate `totalLTV`, `orderCount`, and `averageOrderValue`. A refunded order reduces `totalLTV` within 5 seconds of webhook receipt.

**Verification:** Create test customers and orders via API. Issue a refund webhook. Assert `totalLTV` matches expected value.

### Criterion 3: AI Segment Generation
The AI auto-segmentation feature produces at least 3 distinct audience suggestions (e.g., "Champions," "At Risk," "New Potentials") when run against a dataset of 1,000 customers. At least 80% of generated queries pass Zod validation and execute without error.

**Verification:** Run auto-segmentation against a seeded test database. Count valid segments and divide by total attempts.

### Criterion 4: Campaign Wizard Completion
Maya can create a campaign from a saved audience, select Email + SMS channels, approve AI-generated copy, schedule it for immediate send, and launch it — all without writing code or SQL. The entire flow must be completable in < 15 minutes in a usability test with 3 marketers who have never seen the app.

**Verification:** Moderated usability testing with 3 participants. Time each session. Success if 2/3 complete in < 15 min.

### Criterion 5: Multi-Channel Dispatch with Retry
A campaign sent to 1,000 customers delivers at least 95% of messages successfully (not bounced or failed) across both Email (SendGrid) and SMS (Twilio). Transient provider failures (simulated 500 errors) are retried automatically and eventually succeed.

**Verification:** Send test campaign with 1K synthetic recipients. Inject 10% simulated 500 errors via provider test mode. Assert final success rate ≥ 95% and retry count > 0 for failed jobs.

### Criterion 6: Real-Time Callback Tracking
When a recipient opens an email or clicks a link, the Analytics Dashboard reflects the event within 10 seconds. The bounce-rate alert triggers if simulated bounce rate exceeds 5%.

**Verification:** Use SendGrid test webhooks to simulate open, click, and bounce events. Assert dashboard count increments. Simulate 6% bounce rate and assert alert notification.

### Criterion 7: Revenue Attribution
A customer clicks a campaign link and places an order within 7 days. The order total appears in the campaign's `revenueAttributed` field and is visible in the dashboard.

**Verification:** Create campaign with tracked link. Simulate click via test event. Create order for same customer within 7-day window. Assert attribution in `CampaignStats`.

### Criterion 8: System Health Observability
An admin can view BullMQ queue depths, worker counts, ingestion throughput, and DLQ size in a single system health view. All metrics update within 30 seconds of ground truth.

**Verification:** Load test ingestion and dispatch. Open system health view. Assert displayed numbers match Redis/BullMQ admin values within 30s.

### Criterion 9: Compliance Ready
The system includes functional unsubscribe links in every email, honors SMS STOP commands, and supports GDPR data export and deletion with < 1 hour processing time.

**Verification:** Send test email and click unsubscribe; assert `emailOptOut` updates. Send STOP to Twilio number; assert `smsOptOut` updates. Request GDPR export and deletion; assert completion within 1 hour.

### Criterion 10: Performance Under Load
With 100,000 customers in the database, the dashboard loads in < 2 seconds, segment count queries return in < 10 seconds, and the API sustains 120 requests/minute without error.

**Verification:** Seed database with 100K synthetic customers. Run k6 load test against API. Measure dashboard load time via Lighthouse or manual timer.

---

## Definition of Done

This Definition of Done applies to every feature, user story, and engineering task in the MVP. A ticket is not closed until every item is checked.

### Engineering
- [ ] **Code Complete:** All acceptance criteria for the ticket are implemented.
- [ ] **Type Safety:** Zero TypeScript errors (`tsc --noEmit` passes). No `any` types without explicit TODO comment and tech-debt ticket.
- [ ] **Test Coverage:** Unit tests cover all business logic paths. Integration tests cover every API endpoint and database transaction. Minimum 70% line coverage reported by `jest --coverage`.
- [ ] **Database Migrations:** Prisma migration is generated, named descriptively, and rollback-tested on a staging copy of production schema.
- [ ] **API Documentation:** OpenAPI spec updated for new or changed endpoints. Swagger UI renders correctly.
- [ ] **Error Handling:** All async functions have `.catch()` or `try/catch`. All API errors return structured `ApiError` envelopes. No unhandled promise rejections.
- [ ] **Logging:** Every significant operation (ingestion job start, campaign launch, AI generation) emits a structured `INFO` log. Every failure emits a structured `ERROR` log with `requestId`.
- [ ] **Security Review:** No secrets in code. Input validated via Zod. SQL injection prevented via Prisma (no raw queries without review). Auth middleware applied to all non-public routes.

### Review & Quality
- [ ] **Peer Review:** Code reviewed and approved by at least one engineer who did not write the code. Review comments resolved.
- [ ] **PR Description:** Includes "What," "Why," and "How to Test" sections. Linked to PRD acceptance criteria.
- [ ] **Linting:** ESLint + Prettier pass with zero warnings (`eslint . --max-warnings=0`).
- [ ] **No Console Logs:** No `console.log` in production code. Use `pino` logger.

### Deployment & Verification
- [ ] **Staging Deploy:** Feature is deployed to staging environment and smoke-tested by author.
- [ ] **Production Deploy:** Feature is deployed to production via CI/CD pipeline with zero-downtime strategy (blue-green or rolling).
- [ ] **Monitoring:** Dashboards and alerts verified in production. If the feature introduces new metrics, Grafana panels are configured.
- [ ] **Feature Flag:** If the feature is risky or large, it is gated behind a LaunchDarkly (or env-based) feature flag and rolled out to 10% of users before 100%.

### Product & Documentation
- [ ] **PRD Alignment:** Implementation matches the PRD. If a deviation is necessary, the PRD is updated and deviation is documented in the ticket.
- [ ] **User-Facing Copy:** All UI text reviewed for grammar, clarity, and brand voice. No placeholder text ("Lorem ipsum").
- [ ] **Accessibility:** New UI components pass axe-core automated checks. Color contrast meets WCAG 2.1 AA.
- [ ] **Mobile Responsive:** Dashboard pages are usable on 375px-wide viewports (iPhone SE) without horizontal scroll.
- [ ] **Analytics Instrumentation:** Relevant product events are tracked (e.g., "Campaign Created," "AI Segment Generated") for the Success Metrics dashboard.

### Exception Process
If a ticket cannot meet a specific DoD item due to time constraints or technical blockers, the exception must be:
1. Documented in the ticket with a specific reason.
2. Approved by the Senior Staff Engineer (author of this PRD).
3. Given a follow-up ticket with a target resolution date.

No exceptions are permitted for: security review, peer review, or staging deploy.
