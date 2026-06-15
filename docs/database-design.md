# Xeno AI-Native Mini CRM — Database Design

**Author:** Senior Staff Engineer, Platform Architecture  
**Date:** 2026-06-14  
**Status:** Draft v1.0  
**Companion Documents:** [PRD.md](./PRD.md), [architecture.md](./architecture.md)  
**Target Database:** PostgreSQL 16  
**ORM:** Prisma 5.x

---

## Table of Contents

1. [ER Diagram](#er-diagram)
2. [Prisma Schema Documentation](#prisma-schema-documentation)
3. [SQL DDL](#sql-ddl)
4. [Example Queries](#example-queries)
5. [Index Strategy & Query Optimization](#index-strategy--query-optimization)

---

## ER Diagram

The CRM schema is centered on the **Account** table as the multi-tenant boundary, with **Customer** as the core identity entity. Orders, Segments, Campaigns, and Communications all hang off Account. CommunicationEvent is an append-only event stream that references both Communication and Customer for fast attribution queries.

### Entity Relationship Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                    Account                                  │
│  ├─ id (PK)                                                                 │
│  ├─ name                                                                    │
│  ├─ createdAt                                                               │
│  └─ updatedAt                                                               │
│                                                                             │
│  1 ──────────────────────────────────────────────────────────────────────● N│
│  │ Customer                                                                  │
│  │  ├─ id (PK)                                                               │
│  │  ├─ accountId (FK ────────────────┐                                      │
│  │  ├─ email                         │                                      │
│  │  ├─ emailHash (UQ)                │                                      │
│  │  ├─ phone                         │                                      │
│  │  ├─ phoneNormalized (UQ)          │                                      │
│  │  ├─ totalLTV                      │                                      │
│  │  ├─ orderCount                    │                                      │
│  │  ├─ averageOrderValue             │                                      │
│  │  └─ ...                           │                                      │
│  │                                   │                                      │
│  │  1 ───────────────────────────────┼───────● N Order                     │
│  │  │  ├─ id (PK)                     │      ├─ accountId (FK ─────────────┘
│  │  │  ├─ customerId (FK ◄───────────┘      ├─ customerId (FK)
│  │  │                                       ├─ externalId + source (UQ)
│  │  │                                       └─ ...
│  │  │
│  │  1 ────────────────────────────────────────● N Communication (Message)
│  │     │  ├─ id (PK)
│  │     │  ├─ accountId
│  │     │  ├─ campaignId (FK ──────┐
│  │     │  ├─ customerId (FK ◄─────┘
│  │     │  ├─ channel
│  │     │  ├─ status
│  │     │  └─ ...
│  │     │
│  │     1 ──────────────────────────────────────● N CommunicationEvent
│  │        │  ├─ id (PK)
│  │        │  ├─ communicationId (FK ────────┐
│  │        │  ├─ customerId (FK ◄────────────┘
│  │        │  ├─ eventType
│  │        │  ├─ timestamp
│  │        │  └─ ...
│  │
│  ├─ 1 ────────────────────────────────────────● N Segment
│  │     │  ├─ id (PK)
│  │     │  ├─ accountId (FK)
│  │     │  ├─ name
│  │     │  ├─ definition (JSON)
│  │     │  └─ ...
│  │
│  │  1 ────────────────────────────────────────● N Campaign
│  │     │  ├─ id (PK)
│  │     │  ├─ accountId (FK)
│  │     │  ├─ segmentId (FK ──────┐
│  │     │  ├─ status             │
│  │     │  └─ ...                │
│  │     │                        │
│  │     │  1 ◄───────────────────┘
│  │     │
│  │     ├─ 1 ─────────────────────────────────● 1 CampaignStats
│  │     │   │  ├─ id (PK)
│  │     │   │  ├─ campaignId (FK, UQ)
│  │     │   │  ├─ sentCount
│  │     │   │  ├─ openCount
│  │     │   │  └─ ...
│  │
│  ├─ 1 ────────────────────────────────────────● N ChannelProvider
│  │     │  ├─ id (PK)
│  │     │  ├─ accountId (FK)
│  │     │  ├─ name
│  │     │  └─ config (JSON)
│  │
│  └─ 1 ────────────────────────────────────────● N CustomerImportJob
        │  ├─ id (PK)
        │  ├─ accountId (FK)
        │  ├─ type
        │  └─ status
└─────────────────────────────────────────────────────────────────────────────┘
```

### Cardinality Summary

| Parent | Child | Cardinality | Foreign Key | On Delete |
|---|---|---|---|---|
| Account | Customer | 1:N | `Customer.accountId` | `CASCADE` |
| Account | Order | 1:N | `Order.accountId` | `CASCADE` |
| Account | Segment | 1:N | `Segment.accountId` | `CASCADE` |
| Account | Campaign | 1:N | `Campaign.accountId` | `CASCADE` |
| Account | Communication | 1:N | `Communication.accountId` | `CASCADE` |
| Customer | Order | 1:N | `Order.customerId` | `SET NULL` |
| Customer | Communication | 1:N | `Communication.customerId` | `CASCADE` |
| Customer | CommunicationEvent | 1:N | `CommunicationEvent.customerId` | `CASCADE` |
| Segment | Campaign | 1:N | `Campaign.segmentId` | `RESTRICT` |
| Campaign | Communication | 1:N | `Communication.campaignId` | `CASCADE` |
| Campaign | CampaignStats | 1:1 | `CampaignStats.campaignId` | `CASCADE` |
| Communication | CommunicationEvent | 1:N | `CommunicationEvent.communicationId` | `CASCADE` |
| Account | ChannelProvider | 1:N | `ChannelProvider.accountId` | `CASCADE` |
| Account | CustomerImportJob | 1:N | `CustomerImportJob.accountId` | `CASCADE` |

**On Delete rationale:**
- `CASCADE` on Account → *: Deleting an account should purge all tenant data. This is a GDPR "right to erasure" requirement.
- `SET NULL` on Customer → Order: A customer may be merged or deleted, but financial records (orders) must be preserved for accounting. The order becomes a "guest order."
- `RESTRICT` on Segment → Campaign: You cannot delete a segment that is actively referenced by a campaign. Force the user to archive or reassign campaigns first.
- `CASCADE` on Campaign → Communication: Deleting a draft campaign removes its queued messages.
- `CASCADE` on Communication → CommunicationEvent: Events are meaningless without their parent communication.

## Prisma Schema Documentation

This section documents every field, relationship, and design decision in `prisma/schema.prisma`. It is intended as the single source of truth for engineers implementing API routes, background workers, and analytics queries.

---

### model Account

```prisma
model Account {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  customers      Customer[]
  orders         Order[]
  segments       Segment[]
  campaigns      Campaign[]
  communications Communication[]

  @@index([createdAt])
}
```

**Design notes:**
- `id` uses `uuid()` for security-by-obscurity in URLs and to support multi-region ID generation without coordination.
- `createdAt` index supports account-list queries and time-based admin reports. Not unique or composite because account volume is low (< 10,000 accounts at enterprise scale).
- One-to-many relations to all tenant-scoped tables. No `@relation` directive is needed on this side; Prisma infers it from the child model.

---

### model Customer

```prisma
model Customer {
  id              String   @id @default(uuid())
  accountId       String
  email           String?
  emailHash       String?  @unique
  phone           String?
  phoneNormalized String?  @unique
  firstName       String?
  lastName        String?
  timezone        String   @default("UTC")
  emailOptOut     Boolean  @default(false)
  smsOptOut       Boolean  @default(false)
  totalLTV        Decimal  @default(0) @db.Decimal(12, 2)
  orderCount      Int      @default(0)
  averageOrderValue Decimal @default(0) @db.Decimal(12, 2)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  account        Account         @relation(fields: [accountId], references: [id])
  orders         Order[]
  communications Communication[]
  events         CommunicationEvent[]

  @@index([accountId, createdAt])
  @@index([emailHash])
  @@index([phoneNormalized])
}
```

**Design notes:**
- `emailHash` is `SHA-256(email)` applied in application code before insert. We index and unique-constrain the hash, not the raw email, for two reasons: (a) case-insensitive dedup without relying on a collation, (b) if we ever need to encrypt emails at rest, the hash remains queryable while the plaintext does not.
- `phoneNormalized` stores E.164 format (`+14155552671`). The `@unique` is technically a partial unique constraint in Prisma (it creates a standard B-tree unique index, which means only one record can have `phoneNormalized = NULL`). For records with both email and phone, this is acceptable. For records with only phone, it enforces phone-level dedup.
- `totalLTV`, `orderCount`, and `averageOrderValue` are denormalized aggregates maintained by the `aggregate.recompute` worker. They are never written by API routes directly.
- Decimal(12, 2) supports prices up to $999,999,999.99 — sufficient for B2B orders. Scale to (14, 2) if enterprise contracts exceed this.
- `@@index([accountId, createdAt])` enables `WHERE accountId = X ORDER BY createdAt DESC` for customer list pagination.

---

### model Order

```prisma
model Order {
  id         String   @id @default(uuid())
  accountId  String
  customerId String?
  externalId String
  source     String
  status     String
  total      Decimal  @db.Decimal(12, 2)
  currency   String   @default("USD")
  lineItems  Json
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  account  Account   @relation(fields: [accountId], references: [id])
  customer Customer? @relation(fields: [customerId], references: [id])

  @@unique([externalId, source])
  @@index([accountId, customerId])
  @@index([createdAt])
}
```

**Design notes:**
- `customerId` is nullable to support guest checkout. The ingestion worker attempts retroactive linking by matching `Order.guestEmail` → `Customer.email`, but this is not stored in schema to keep the model minimal.
- `@@unique([externalId, source])` enforces idempotency. A Shopify order and a WooCommerce order can share the same external ID without collision because the source is part of the key.
- `lineItems` is JSONB to avoid a separate `OrderLineItem` table at MVP. Each element is `{ productId, sku, name, qty, unitPrice, total }`. PostgreSQL JSONB supports GIN indexes for nested lookups, but we do not add one until "revenue by SKU" becomes a hot query.
- `@@index([accountId, customerId])` covers the customer profile page query: "show me this customer's last 10 orders."

---

### model Segment

```prisma
model Segment {
  id             String   @id @default(uuid())
  accountId      String
  name           String
  description    String?
  definition     Json
  version        Int      @default(1)
  estimatedCount Int?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  account   Account    @relation(fields: [accountId], references: [id])
  campaigns Campaign[]

  @@index([accountId, createdAt])
}
```

**Design notes:**
- `definition` stores the segment query payload. For AI segments: `{ type: "ai", query: "customers who spent > $500" }`. For rule segments: `{ type: "rule", query: { totalLTV: { gt: "500.00" } } }`. JSONB accommodates both shapes without schema polymorphism.
- `version` enables snapshotting. When a user edits a segment, we increment the version and create a new snapshot. Existing campaigns reference the version they were launched with.
- `estimatedCount` is cached from the last execution. It is recalculated on demand or after a bulk ingestion, with a 5-minute Redis TTL.
- No unique constraint on `name` per account — we allow duplicate names and warn in the UI rather than failing at the DB level (better UX for marketers).

---

### model Campaign

```prisma
model Campaign {
  id          String   @id @default(uuid())
  accountId   String
  segmentId   String
  name        String
  status      String
  channels    String[]
  scheduledAt DateTime?
  completedAt DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  account        Account         @relation(fields: [accountId], references: [id])
  segment        Segment         @relation(fields: [segmentId], references: [id])
  communications Communication[]
  stats          CampaignStats?

  @@index([accountId, status])
  @@index([scheduledAt])
}
```

**Design notes:**
- `status` is a string, not an enum. Prisma enums map to PostgreSQL native enums, which require a migration to modify. Using a string gives us flexibility to add statuses (e.g., "ARCHIVED") without DDL. Validation happens at the application layer (Zod schema) and Prisma middleware.
- `channels` is a string array (`String[]`). PostgreSQL stores this as `TEXT[]`. The frontend presents checkboxes (Email, SMS); the backend validates against `['EMAIL', 'SMS']`. This array approach avoids a separate `CampaignChannel` junction table.
- `scheduledAt` index is critical: the dispatch scheduler polls `WHERE status = 'SCHEDULED' AND scheduledAt <= NOW()` to find campaigns ready to launch. Without this index, the scheduler performs a sequential scan over all campaigns.
- `CampaignStats` is a 1:1 relation (one stats row per campaign). Prisma represents this as an optional relation on the Campaign side (`stats CampaignStats?`) and a required relation on the CampaignStats side.

---

### model Communication

```prisma
model Communication {
  id                String   @id @default(uuid())
  accountId         String
  campaignId        String
  customerId        String
  channel           String
  subject           String?
  body              String
  provider          String
  providerMessageId String?
  status            String   @default("QUEUED")
  sentAt            DateTime?
  createdAt         DateTime @default(now())

  campaign Campaign          @relation(fields: [campaignId], references: [id])
  customer Customer          @relation(fields: [customerId], references: [id])
  events   CommunicationEvent[]

  @@index([campaignId, status])
  @@index([customerId, createdAt])
  @@index([accountId, createdAt])
}
```

**Design notes:**
- `accountId` is denormalized (not reached through `campaign.accountId`). This enables direct account-scoped queries like `SELECT * FROM Communication WHERE accountId = X` without joining through Campaign. The denormalization is safe because `Communication.campaignId` never changes after creation.
- `body` stores the fully rendered copy (after Handlebars variable substitution). For SMS, this is plain text. For email, this is HTML. Prisma `String` maps to `TEXT` in PostgreSQL, which supports unlimited length (up to 1 GB).
- `providerMessageId` is the SendGrid `sg_message_id` or Twilio `MessageSid`. It is nullable because the ID is assigned asynchronously by the provider and updated after dispatch.
- `@@index([campaignId, status])` is the most critical index in the system. It powers: (a) campaign detail view showing message counts by status, (b) dispatch worker fetching pending messages, (c) analytics computing delivery rates.
- `@@index([customerId, createdAt])` supports "show me this customer's communication history" ordered by recency.

---

### model CommunicationEvent

```prisma
model CommunicationEvent {
  id              String   @id @default(uuid())
  communicationId String
  customerId      String
  eventType       String
  timestamp       DateTime @default(now())
  metadata        Json?
  rawPayload      Json

  communication Communication @relation(fields: [communicationId], references: [id])
  customer      Customer      @relation(fields: [customerId], references: [id])

  @@unique([communicationId, eventType, timestamp])
  @@index([communicationId, eventType])
  @@index([customerId, eventType, timestamp])
  @@index([timestamp])
}
```

**Design notes:**
- This is an **append-only, immutable** table. Rows are never updated or deleted. Archival policy: 365 days for production, 90 days for dev/staging. After retention, rows are exported to S3/Parquet and purged from PostgreSQL.
- `@@unique([communicationId, eventType, timestamp])` prevents duplicate events on provider retries. The granularity is to the second — if a provider sends two identical events in the same second, we deduplicate the second. In practice, this is rare and acceptable.
- `metadata` is provider-specific structured data: `{ ip: "1.2.3.4", userAgent: "...", url: "..." }` for clicks, `{ bounceReason: "mailbox full" }` for bounces. It is JSONB with a GIN index that we add only if metadata-filtering queries become common.
- `rawPayload` preserves the complete provider event verbatim. This is invaluable for debugging provider discrepancies. It is not indexed (would be enormous) and is excluded from `SELECT *` in application code.
- `@@index([timestamp])` supports time-series queries: "how many bounces in the last hour?" and "show me events from yesterday for debugging."
- `@@index([customerId, eventType, timestamp])` enables cohort analysis: "for customers who opened an email last week, who placed an order this week?" This is a composite index because cohort queries always filter by customer and event type before ordering by time.

---

### Supporting Tables

#### model CampaignStats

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

  campaign Campaign @relation(fields: [campaignId], references: [id])
}
```

**Design notes:**
- Intentionally denormalized. See [Denormalization Rationale](#denormalization-rationale) in the architecture document for full discussion.
- All count updates are atomic `increment` operations. No application-level reads-before-writes, which eliminates race conditions during burst dispatch.
- `revenueAttributed` is updated by the revenue attribution worker, which scans orders placed within 7 days of a click and links them to the campaign.

#### model ChannelProvider

```prisma
model ChannelProvider {
  id        String   @id @default(uuid())
  accountId String
  name      String
  config    Json
  isDefault Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([accountId, name])
}
```

**Design notes:**
- `config` is provider-specific JSON: `{ apiKey, fromEmail, fromPhone, region }`. Secrets are encrypted at the application layer before storage (AES-256-GCM), or stored in a secret manager with only a reference here.
- `isDefault` is a soft boolean. The Channel Service selects the provider with `isDefault = true` for the requested channel. No unique constraint on `isDefault` per account — if multiple providers are default, the service picks the first and logs a warning.

#### model CustomerImportJob

```prisma
model CustomerImportJob {
  id               String   @id @default(uuid())
  accountId        String
  type             String
  status           String
  totalRecords     Int      @default(0)
  processedRecords Int      @default(0)
  failedRecords    Int      @default(0)
  errors           Json?
  createdAt        DateTime @default(now())
  completedAt      DateTime?

  @@index([accountId, status])
  @@index([createdAt])
}
```

**Design notes:**
- `errors` stores up to 100 error objects: `[{ row: 42, message: "Invalid email format" }]`. For very large imports with thousands of errors, we truncate to the first 100 and log the full list to a file/S3.
- `completedAt` is null until the job finishes. This allows querying for "all jobs in progress" via `WHERE completedAt IS NULL`.

## SQL DDL

This section provides vendor-aligned PostgreSQL 16 DDL that is exactly equivalent to the Prisma schema. It is useful for DBAs reviewing migrations, for seed scripts, and for teams that need to hand-tune DDL before Prisma generates it.

### Schema Setup

```sql
-- Create the application schema (optional; Prisma defaults to "public")
CREATE SCHEMA IF NOT EXISTS crm;

-- Enable UUID extension if using managed Postgres without it pre-installed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### Account

```sql
CREATE TABLE "Account" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "idx_Account_createdAt" ON "Account" ("createdAt");

COMMENT ON TABLE "Account" IS 'Multi-tenant boundary. All other tables reference this.';
```

### Customer

```sql
CREATE TABLE "Customer" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,

    "email" TEXT,
    "emailHash" TEXT UNIQUE,
    "phone" TEXT,
    "phoneNormalized" TEXT UNIQUE,

    "firstName" TEXT,
    "lastName" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',

    "emailOptOut" BOOLEAN NOT NULL DEFAULT FALSE,
    "smsOptOut" BOOLEAN NOT NULL DEFAULT FALSE,

    "totalLTV" DECIMAL(12, 2) NOT NULL DEFAULT 0,
    "orderCount" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DECIMAL(12, 2) NOT NULL DEFAULT 0,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_Customer_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE
);

CREATE INDEX "idx_Customer_accountId_createdAt"
    ON "Customer" ("accountId", "createdAt");

CREATE INDEX "idx_Customer_emailHash"
    ON "Customer" ("emailHash");

CREATE INDEX "idx_Customer_phoneNormalized"
    ON "Customer" ("phoneNormalized");

COMMENT ON TABLE "Customer" IS 'Shopper identity. emailHash and phoneNormalized enforce deduplication.';
COMMENT ON COLUMN "Customer"."emailHash" IS 'SHA-256(email). Used for O(1) dedup lookups.';
COMMENT ON COLUMN "Customer"."totalLTV" IS 'Denormalized aggregate. Updated by worker, not API.';
```

### Order

```sql
CREATE TABLE "Order" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,
    "customerId" UUID,

    "externalId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL,

    "total" DECIMAL(12, 2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "lineItems" JSONB NOT NULL DEFAULT '[]'::jsonb,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_Order_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE,

    CONSTRAINT "fk_Order_customerId"
        FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
        ON DELETE SET NULL,

    CONSTRAINT "uq_Order_externalId_source"
        UNIQUE ("externalId", "source")
);

CREATE INDEX "idx_Order_accountId_customerId"
    ON "Order" ("accountId", "customerId");

CREATE INDEX "idx_Order_createdAt"
    ON "Order" ("createdAt");

COMMENT ON TABLE "Order" IS 'Purchase event. lineItems is JSONB to avoid a separate line-item table at MVP.';
COMMENT ON COLUMN "Order"."externalId" IS 'Platform order ID. Combined with source for idempotency.';
```

### Segment

```sql
CREATE TABLE "Segment" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,

    "name" TEXT NOT NULL,
    "description" TEXT,
    "definition" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "version" INTEGER NOT NULL DEFAULT 1,
    "estimatedCount" INTEGER,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_Segment_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE
);

CREATE INDEX "idx_Segment_accountId_createdAt"
    ON "Segment" ("accountId", "createdAt");

COMMENT ON TABLE "Segment" IS 'Audience segment. definition is polymorphic JSONB (rule-based or AI-generated).';
```

### Campaign

```sql
CREATE TABLE "Campaign" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,
    "segmentId" UUID NOT NULL,

    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "channels" TEXT[] NOT NULL DEFAULT '{}'::text[],

    "scheduledAt" TIMESTAMPTZ,
    "completedAt" TIMESTAMPTZ,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_Campaign_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE,

    CONSTRAINT "fk_Campaign_segmentId"
        FOREIGN KEY ("segmentId") REFERENCES "Segment"("id")
        ON DELETE RESTRICT
);

CREATE INDEX "idx_Campaign_accountId_status"
    ON "Campaign" ("accountId", "status");

CREATE INDEX "idx_Campaign_scheduledAt"
    ON "Campaign" ("scheduledAt");

COMMENT ON TABLE "Campaign" IS 'Marketing campaign. status is a string (not enum) for flexibility without DDL migrations.';
COMMENT ON COLUMN "Campaign"."channels" IS 'PostgreSQL text array. Validated in application layer to [EMAIL, SMS].';
```

### Communication

```sql
CREATE TABLE "Communication" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "customerId" UUID NOT NULL,

    "channel" TEXT NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerMessageId" TEXT,

    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "sentAt" TIMESTAMPTZ,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_Communication_campaignId"
        FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id")
        ON DELETE CASCADE,

    CONSTRAINT "fk_Communication_customerId"
        FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
        ON DELETE CASCADE
);

CREATE INDEX "idx_Communication_campaignId_status"
    ON "Communication" ("campaignId", "status");

CREATE INDEX "idx_Communication_customerId_createdAt"
    ON "Communication" ("customerId", "createdAt");

CREATE INDEX "idx_Communication_accountId_createdAt"
    ON "Communication" ("accountId", "createdAt");

COMMENT ON TABLE "Communication" IS 'Individual message sent to a customer. accountId is denormalized for direct account-scoped queries.';
COMMENT ON COLUMN "Communication"."body" IS 'Fully rendered copy after Handlebars substitution. Unlimited length via PostgreSQL TEXT.';
```

### CommunicationEvent

```sql
CREATE TABLE "CommunicationEvent" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "communicationId" UUID NOT NULL,
    "customerId" UUID NOT NULL,

    "eventType" TEXT NOT NULL,
    "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "metadata" JSONB,
    "rawPayload" JSONB NOT NULL DEFAULT '{}'::jsonb,

    CONSTRAINT "fk_CommunicationEvent_communicationId"
        FOREIGN KEY ("communicationId") REFERENCES "Communication"("id")
        ON DELETE CASCADE,

    CONSTRAINT "fk_CommunicationEvent_customerId"
        FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
        ON DELETE CASCADE,

    CONSTRAINT "uq_CommunicationEvent_comm_event_ts"
        UNIQUE ("communicationId", "eventType", "timestamp")
);

CREATE INDEX "idx_CommunicationEvent_communicationId_eventType"
    ON "CommunicationEvent" ("communicationId", "eventType");

CREATE INDEX "idx_CommunicationEvent_customerId_eventType_timestamp"
    ON "CommunicationEvent" ("customerId", "eventType", "timestamp");

CREATE INDEX "idx_CommunicationEvent_timestamp"
    ON "CommunicationEvent" ("timestamp");

COMMENT ON TABLE "CommunicationEvent" IS 'Append-only event stream from provider callbacks. Never updated or deleted.';
COMMENT ON COLUMN "CommunicationEvent"."rawPayload" IS 'Original provider payload preserved verbatim for debugging.';
```

### CampaignStats

```sql
CREATE TABLE "CampaignStats" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "campaignId" UUID NOT NULL UNIQUE,

    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredCount" INTEGER NOT NULL DEFAULT 0,
    "openCount" INTEGER NOT NULL DEFAULT 0,
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "bounceCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "revenueAttributed" DECIMAL(12, 2) NOT NULL DEFAULT 0,

    CONSTRAINT "fk_CampaignStats_campaignId"
        FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id")
        ON DELETE CASCADE
);

COMMENT ON TABLE "CampaignStats" IS 'Denormalized aggregate for fast dashboard queries. Updated atomically by analytics workers.';
```

### ChannelProvider

```sql
CREATE TABLE "ChannelProvider" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,

    "name" TEXT NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "isDefault" BOOLEAN NOT NULL DEFAULT FALSE,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "fk_ChannelProvider_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE
);

CREATE INDEX "idx_ChannelProvider_accountId_name"
    ON "ChannelProvider" ("accountId", "name");

COMMENT ON TABLE "ChannelProvider" IS 'Third-party provider config per account (SendGrid, Twilio). Secrets should be encrypted in application layer.';
```

### CustomerImportJob

```sql
CREATE TABLE "CustomerImportJob" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "accountId" UUID NOT NULL,

    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "totalRecords" INTEGER NOT NULL DEFAULT 0,
    "processedRecords" INTEGER NOT NULL DEFAULT 0,
    "failedRecords" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "completedAt" TIMESTAMPTZ,

    CONSTRAINT "fk_CustomerImportJob_accountId"
        FOREIGN KEY ("accountId") REFERENCES "Account"("id")
        ON DELETE CASCADE
);

CREATE INDEX "idx_CustomerImportJob_accountId_status"
    ON "CustomerImportJob" ("accountId", "status");

CREATE INDEX "idx_CustomerImportJob_createdAt"
    ON "CustomerImportJob" ("createdAt");

COMMENT ON TABLE "CustomerImportJob" IS 'Audit trail for bulk ingestion. errors stores up to 100 objects, truncated for large imports.';
```

### DDL Summary

| Table | Rows (MVP est.) | Indexes | Constraints | JSONB Columns |
|---|---|---|---|---|
| Account | < 1,000 | 1 | 0 | 0 |
| Customer | 1,000,000 | 3 | 2 FK | 0 |
| Order | 2,000,000 | 3 | 2 FK + 1 UQ | 1 |
| Segment | 10,000 | 1 | 1 FK | 1 |
| Campaign | 50,000 | 2 | 2 FK | 0 |
| Communication | 5,000,000 | 3 | 2 FK | 0 |
| CommunicationEvent | 50,000,000 | 4 | 2 FK + 1 UQ | 2 |
| CampaignStats | 50,000 | 0 | 1 FK + 1 UQ | 0 |
| ChannelProvider | 500 | 1 | 1 FK | 1 |
| CustomerImportJob | 10,000 | 2 | 1 FK | 1 |
| **Total** | **~58M** | **20** | **16 FK + 3 UQ** | **6** |

## Example Queries

This section contains production-representative SQL queries that the application will execute. Each query includes a description, the Prisma equivalent (where applicable), and optimization notes.

---

### Q1: List Customers (Paginated, Account-Scoped)

**Use case:** Dashboard customer table. Sorted by recency.

```sql
SELECT "id", "email", "firstName", "lastName", "totalLTV", "orderCount", "createdAt"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
ORDER BY "createdAt" DESC
LIMIT 20
OFFSET 0;
```

**Indexes hit:** `idx_Customer_accountId_createdAt` (composite B-tree)

**Optimization notes:**
- The composite index `(accountId, createdAt)` is perfectly aligned with the `WHERE` + `ORDER BY` clause. PostgreSQL will perform an **Index Only Scan** if all selected columns are in the index (they are not, so it will be an **Index Scan** + heap fetch).
- For a "cursor-based" pagination (recommended at scale), replace `OFFSET` with `WHERE createdAt < last_seen_timestamp`:

```sql
SELECT "id", "email", "firstName", "lastName", "totalLTV", "createdAt"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
  AND "createdAt" < '2026-06-01T00:00:00Z'
ORDER BY "createdAt" DESC
LIMIT 20;
```

**Why cursor-based?** `OFFSET` forces PostgreSQL to scan and discard `OFFSET` rows before returning results. At `OFFSET 100,000`, this is `O(n)` and gets slower linearly. Cursor-based is `O(limit)` regardless of page depth.

---

### Q2: Customer Profile — Orders + Communications

**Use case:** Single customer profile page showing recent activity.

```sql
-- Orders
SELECT "id", "total", "status", "createdAt"
FROM "Order"
WHERE "customerId" = 'cust-uuid-here'
ORDER BY "createdAt" DESC
LIMIT 10;

-- Communications
SELECT "id", "channel", "status", "subject", "createdAt"
FROM "Communication"
WHERE "customerId" = 'cust-uuid-here'
ORDER BY "createdAt" DESC
LIMIT 10;
```

**Indexes hit:** `idx_Order_accountId_customerId` (partial, customerId is second column), `idx_Communication_customerId_createdAt`

**Optimization notes:**
- Two separate queries are faster than a single JOIN because orders and communications are independent and have different table sizes. A JOIN would produce a Cartesian product requiring `DISTINCT` or subqueries.
- Prisma equivalent uses two separate `findMany` calls inside a `$transaction`:

```typescript
prisma.$transaction([
  prisma.order.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' }, take: 10 }),
  prisma.communication.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' }, take: 10 })
])
```

---

### Q3: Deduplication Lookup (Email or Phone)

**Use case:** Ingestion worker checks if a customer already exists before insert.

```sql
SELECT "id"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
  AND ("emailHash" = 'sha256_value' OR "phoneNormalized" = '+14155552671')
LIMIT 1;
```

**Indexes hit:** `idx_Customer_emailHash` (B-tree, unique) or `idx_Customer_phoneNormalized`

**Optimization notes:**
- `OR` conditions often prevent index usage because PostgreSQL must scan both indexes and merge results. However, when `emailHash` is unique (and the most common case), the planner chooses an **Index Scan** on `emailHash` and stops after 1 row.
- If we frequently dedup by phone only, consider rewriting as two `UNION` queries for better planner estimates:

```sql
SELECT "id" FROM "Customer" WHERE "emailHash" = 'sha256_value'
UNION ALL
SELECT "id" FROM "Customer" WHERE "phoneNormalized" = '+14155552671';
```

---

### Q4: Segment Execution — High-Value Customers

**Use case:** Execute a rule-based segment: "customers with totalLTV > 500"

```sql
SELECT "id", "email", "firstName", "lastName", "totalLTV"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
  AND "totalLTV" > 500.00
ORDER BY "totalLTV" DESC;
```

**Execution plan estimate:** `Index Scan using idx_Customer_accountId_createdAt` → `Filter: totalLTV > 500` → `Sort`

**Optimization notes:**
- There is no dedicated index on `totalLTV`. With 1M customers, a sequential scan is ~50ms — acceptable for a nightly batch job but not for interactive segment preview.
- If segment preview latency exceeds 5 seconds, add a partial index: `CREATE INDEX idx_Customer_high_ltv ON "Customer" ("accountId", "totalLTV") WHERE "totalLTV" > 100`.
- Partial indexes are smaller and faster because they exclude low-value rows that are never queried.

---

### Q5: Campaign Dashboard Aggregate (Denormalized)

**Use case:** Show campaign performance in a single query.

```sql
SELECT
  c."id",
  c."name",
  c."status",
  c."scheduledAt",
  s."sentCount",
  s."deliveredCount",
  s."openCount",
  s."clickCount",
  s."bounceCount",
  s."failedCount",
  s."revenueAttributed",
  ROUND(s."openCount" * 100.0 / NULLIF(s."sentCount", 0), 2) AS "openRate",
  ROUND(s."clickCount" * 100.0 / NULLIF(s."sentCount", 0), 2) AS "clickRate"
FROM "Campaign" c
LEFT JOIN "CampaignStats" s ON c."id" = s."campaignId"
WHERE c."accountId" = 'acc-uuid-here'
  AND c."id" = 'campaign-uuid-here';
```

**Indexes hit:** `idx_Campaign_accountId_status` (partial), `CampaignStats` primary key

**Optimization notes:**
- This query is fast because it joins two small tables (Campaign has ~50K rows, CampaignStats has ~50K rows) on a primary key.
- The `LEFT JOIN` ensures the campaign appears even if stats have not been generated yet (edge case: race condition at launch).
- `NULLIF` prevents division-by-zero on campaigns with zero sends.

---

### Q6: Communication Status Counts by Campaign

**Use case:** Campaign detail view — "Sent: 45,000 / Delivered: 44,200 / Opened: 15,300"

```sql
SELECT
  "status",
  COUNT(*) AS "count"
FROM "Communication"
WHERE "campaignId" = 'campaign-uuid-here'
GROUP BY "status";
```

**Indexes hit:** `idx_Communication_campaignId_status`

**Optimization notes:**
- This is an **Index Only Scan** candidate if the index includes `"status"` as a covering column. Currently it is `(campaignId, status)` — the index alone contains campaignId + status, so PostgreSQL can satisfy the query entirely from the index without touching the heap.
- Estimated execution time: < 5ms for 50K messages.

---

### Q7: CommunicationEvent Timeline (Per Communication)

**Use case:** Debugging a single message — "was it delivered? opened? bounced?"

```sql
SELECT
  "eventType",
  "timestamp",
  "metadata"
FROM "CommunicationEvent"
WHERE "communicationId" = 'comm-uuid-here'
ORDER BY "timestamp" ASC;
```

**Indexes hit:** `idx_CommunicationEvent_communicationId_eventType`

**Optimization notes:**
- The composite index `(communicationId, eventType)` supports this query because `communicationId` is the leading column. PostgreSQL uses the index to find all rows for the communication, then sorts the small result set in memory.
- If we need to filter by event type (e.g., "show only bounces"), the same index is a perfect match: `WHERE "communicationId" = X AND "eventType" = 'BOUNCED'`.

---

### Q8: Revenue Attribution (7-Day Click-Through Window)

**Use case:** Link orders to campaigns where the customer clicked within 7 days.

```sql
SELECT
  o."id" AS "orderId",
  o."total" AS "orderTotal",
  c."id" AS "campaignId",
  c."name" AS "campaignName"
FROM "Order" o
JOIN "Customer" cust ON o."customerId" = cust."id"
JOIN "CommunicationEvent" ce ON cust."id" = ce."customerId"
  AND ce."eventType" = 'CLICKED'
  AND ce."timestamp" >= o."createdAt" - INTERVAL '7 days'
  AND ce."timestamp" < o."createdAt"
JOIN "Communication" comm ON ce."communicationId" = comm."id"
JOIN "Campaign" c ON comm."campaignId" = c."id"
WHERE o."accountId" = 'acc-uuid-here'
  AND o."createdAt" >= '2026-06-01'
ORDER BY o."createdAt" DESC;
```

**Indexes hit:** `idx_Order_accountId_customerId`, `idx_Order_createdAt`, `idx_CommunicationEvent_customerId_eventType_timestamp`

**Optimization notes:**
- This is the most expensive query in the system. It joins 5 tables and filters a 50M-row event stream.
- The time-bounded filter (`ce.timestamp >= o.createdAt - INTERVAL '7 days'`) is not directly indexable because it uses a computed expression. PostgreSQL will scan `idx_CommunicationEvent_customerId_eventType_timestamp` for the customer and apply the time filter in-memory.
- **Optimization path:** Pre-compute attribution in a background job and store it in `CampaignStats.revenueAttributed`. This query is for ad-hoc analysis only, not for dashboard real-time rendering.
- For ad-hoc use, add `LIMIT 100` and run against a read replica.

---

### Q9: Bounce Rate Alert (Sliding Window)

**Use case:** Alert if bounce rate exceeds 5% in the last 1,000 messages or 15 minutes.

```sql
WITH recent_events AS (
  SELECT
    "eventType",
    COUNT(*) FILTER (WHERE "eventType" = 'BOUNCED') AS bounced,
    COUNT(*) FILTER (WHERE "eventType" = 'DELIVERED') AS delivered
  FROM "CommunicationEvent"
  WHERE "timestamp" >= NOW() - INTERVAL '15 minutes'
  ORDER BY "timestamp" DESC
  LIMIT 1000
)
SELECT
  bounced,
  delivered,
  bounced * 100.0 / NULLIF(delivered + bounced, 0) AS "bounceRate"
FROM recent_events;
```

**Indexes hit:** `idx_CommunicationEvent_timestamp`

**Optimization notes:**
- `LIMIT 1000` inside a CTE with `ORDER BY timestamp` is tricky — PostgreSQL may materialize the full table before limiting. A more efficient approach is:

```sql
WITH recent_comm AS (
  SELECT "id"
  FROM "Communication"
  WHERE "createdAt" >= NOW() - INTERVAL '15 minutes'
  ORDER BY "createdAt" DESC
  LIMIT 1000
)
SELECT
  COUNT(*) FILTER (WHERE ce."eventType" = 'BOUNCED') AS bounced,
  COUNT(*) FILTER (WHERE ce."eventType" = 'DELIVERED') AS delivered
FROM recent_comm rc
JOIN "CommunicationEvent" ce ON rc."id" = ce."communicationId";
```

- The optimized version limits on `Communication` first (indexed by `createdAt`), then joins to `CommunicationEvent` on `communicationId`. This avoids scanning the 50M-row event table.

---

### Q10: Cohort Analysis — Opened Email but No Order in 14 Days

**Use case:** Reactivation segment — "high-engagement, low-purchase"

```sql
SELECT DISTINCT cust."id", cust."email", cust."firstName", cust."totalLTV"
FROM "Customer" cust
JOIN "CommunicationEvent" ce_open
  ON cust."id" = ce_open."customerId"
  AND ce_open."eventType" = 'OPENED'
  AND ce_open."timestamp" >= NOW() - INTERVAL '14 days'
WHERE NOT EXISTS (
  SELECT 1 FROM "Order" o
  WHERE o."customerId" = cust."id"
    AND o."createdAt" >= NOW() - INTERVAL '14 days'
)
  AND cust."accountId" = 'acc-uuid-here'
  AND cust."emailOptOut" = FALSE;
```

**Indexes hit:** `idx_CommunicationEvent_customerId_eventType_timestamp`, `idx_Order_accountId_customerId`

**Optimization notes:**
- `NOT EXISTS` is generally more efficient than `LEFT JOIN ... WHERE o.id IS NULL` because PostgreSQL can stop scanning the subquery after finding the first matching order.
- The `DISTINCT` is needed because a customer may have opened multiple emails in the 14-day window.
- This query is expensive on large datasets. For production segment generation, materialize the result into a temporary table or use Prisma's `createMany` into a `SegmentCustomer` junction table.

---

### Q11: Customer LTV Ranking (Window Function)

**Use case:** Tier customers by LTV percentile for VIP treatment.

```sql
SELECT
  "id",
  "email",
  "firstName",
  "totalLTV",
  NTILE(4) OVER (ORDER BY "totalLTV" DESC) AS "ltvQuartile",
  PERCENT_RANK() OVER (ORDER BY "totalLTV" DESC) AS "ltvPercentile"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
  AND "totalLTV" > 0;
```

**Execution plan:** `Index Scan` or `Bitmap Heap Scan` on `idx_Customer_accountId_createdAt` → `Sort` (external sort if > work_mem) → `WindowAgg`

**Optimization notes:**
- Window functions require a sort on the `ORDER BY` column. If there are 1M customers, the sort may spill to disk. Increase `work_mem` per connection (default 4 MB) to 32 MB for analytics queries.
- This query is read-only and analytical. Route it to a read replica, never the primary.
- The `WHERE totalLTV > 0` filter eliminates non-buyers and reduces the sort set significantly.

---

### Q12: Find Duplicate Customers by Email Hash

**Use case:** Data quality audit after ingestion.

```sql
SELECT
  "emailHash",
  COUNT(*) AS "duplicateCount",
  ARRAY_AGG("id") AS "customerIds"
FROM "Customer"
WHERE "accountId" = 'acc-uuid-here'
  AND "emailHash" IS NOT NULL
GROUP BY "emailHash"
HAVING COUNT(*) > 1;
```

**Indexes hit:** `idx_Customer_emailHash`

**Optimization notes:**
- The `UNIQUE` constraint on `emailHash` should prevent duplicates, but this query catches edge cases: ingestion race conditions, unique constraint failures that were silently swallowed, or manual DB inserts.
- `ARRAY_AGG` is PostgreSQL-specific and extremely useful for debugging. In Prisma, use `$queryRaw` for this query.

---

### Query Performance Budget

| Query | Table Size | Target Latency | Max Acceptable Latency |
|---|---|---|---|
| Q1 — Customer list | 1M rows | < 50 ms | 200 ms |
| Q2 — Customer profile | 1M + 2M rows | < 30 ms | 100 ms |
| Q3 — Deduplication | 1M rows | < 10 ms | 50 ms |
| Q4 — Segment execution | 1M rows | < 5 s | 10 s |
| Q5 — Campaign aggregate | 50K + 50K rows | < 10 ms | 50 ms |
| Q6 — Status counts | 5M rows | < 5 ms | 20 ms |
| Q7 — Event timeline | 50M rows | < 20 ms | 100 ms |
| Q8 — Revenue attribution | 50M rows | < 2 s* | 5 s |
| Q9 — Bounce alert | 50M rows | < 100 ms | 500 ms |
| Q10 — Cohort analysis | 1M + 50M rows | < 3 s* | 10 s |
| Q11 — LTV ranking | 1M rows | < 500 ms* | 2 s |

\* These targets assume execution on a **read replica** with `work_mem = 32 MB`. Execution on the primary database is not recommended for analytical queries.

## Index Strategy & Query Optimization
