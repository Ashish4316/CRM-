// @xeno/types — Shared TypeScript types for the Xeno CRM monorepo
//
// This package contains type definitions consumed by all apps and packages.
// It must have zero runtime dependencies and zero side effects.
//
// Import pattern:
//   import { Customer, Order } from '@xeno/types';
//   import type { CampaignStatus } from '@xeno/types/campaign';

// === Domain Types ===

export type Account = {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Customer = {
  id: string;
  accountId: string;
  email: string | null;
  emailHash: string | null;
  phone: string | null;
  phoneNormalized: string | null;
  firstName: string | null;
  lastName: string | null;
  timezone: string;
  emailOptOut: boolean;
  smsOptOut: boolean;
  totalLTV: number;
  orderCount: number;
  averageOrderValue: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Order = {
  id: string;
  accountId: string;
  customerId: string | null;
  externalId: string;
  source: string;
  status: string;
  total: number;
  currency: string;
  lineItems: OrderLineItem[];
  createdAt: Date;
  updatedAt: Date;
};

export type OrderLineItem = {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
};

export type Segment = {
  id: string;
  accountId: string;
  name: string;
  description: string | null;
  definition: SegmentDefinition;
  version: number;
  estimatedCount: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export type SegmentDefinition =
  | { type: 'rule'; query: Record<string, unknown> }
  | { type: 'ai'; query: string };

export type CampaignStatus =
  | 'DRAFT'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED';

export type Campaign = {
  id: string;
  accountId: string;
  segmentId: string;
  name: string;
  message: string;
  status: CampaignStatus;
  channels: ('EMAIL' | 'SMS')[];
  scheduledAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Communication = {
  id: string;
  accountId: string;
  campaignId: string;
  customerId: string;
  channel: 'EMAIL' | 'SMS';
  subject: string | null;
  body: string;
  provider: string;
  providerMessageId: string | null;
  status: CommunicationStatus;
  sentAt: Date | null;
  createdAt: Date;
};

export type CommunicationStatus =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'OPENED'
  | 'CLICKED'
  | 'BOUNCED'
  | 'FAILED';

export type CommunicationEvent = {
  id: string;
  communicationId: string;
  customerId: string;
  eventType: CommunicationEventType;
  timestamp: Date;
  metadata: Record<string, unknown> | null;
  rawPayload: Record<string, unknown>;
};

export type CommunicationEventType =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'OPENED'
  | 'CLICKED'
  | 'BOUNCED'
  | 'COMPLAINED'
  | 'UNSUBSCRIBED'
  | 'FAILED';

// === API Types ===

export type ApiError = {
  code: string;
  message: string;
  details?: Array<{ field: string; issue: string }>;
  requestId: string;
};

export type PaginationMeta = {
  hasNextPage: boolean;
  nextCursor?: string;
  totalCount?: number;
};

export type ApiResponse<T> = {
  data: T;
  meta?: PaginationMeta;
  error?: ApiError;
};

// === BullMQ Job Types ===

export type IngestionJobPayload = {
  importJobId: string;
  batchIndex: number;
  rows: Array<Record<string, unknown>>;
};

/**
 * Payload enqueued onto the 'dispatch' BullMQ queue for every
 * customer × channel message that needs to be sent.
 *
 * The worker uses this to:
 *  1. Look up the Communication record (communicationId)
 *  2. POST to channel-service /internal/channel/send
 *  3. Update Communication status + providerMessageId
 */
export type DispatchJobPayload = {
  communicationId: string;   // Communication row ID — updated after dispatch
  campaignId:      string;
  customerId:      string;
  accountId:       string;
  channel:         'EMAIL' | 'SMS';
  message:         string;   // Rendered message body
  recipientEmail?: string;   // Set when channel === 'EMAIL'
  recipientPhone?: string;   // Set when channel === 'SMS'
};

export type AIGenerationJobPayload = {
  generationType: 'segment' | 'message';
  context: Record<string, unknown>;
  accountId: string;
  campaignId?: string;
};

// === Channel Service Types ===

export type Channel = 'EMAIL' | 'SMS';

export type EmailProviderConfig = {
  apiKey: string;
  fromEmail: string;
  region?: string;
};

export type SmsProviderConfig = {
  apiKey: string;
  fromPhone: string;
  region?: string;
};

export type DeliveryReceipt = {
  providerMessageId: string;
  status: CommunicationStatus;
  timestamp: Date;
  metadata?: Record<string, unknown>;
};

// === Analytics Types ===

export type CampaignStats = {
  campaignId: string;
  sentCount: number;
  deliveredCount: number;
  openCount: number;
  clickCount: number;
  bounceCount: number;
  failedCount: number;
  revenueAttributed: number;
};

export type CampaignMetrics = CampaignStats & {
  openRate: number;
  clickRate: number;
  bounceRate: number;
};

// === Auth Types ===

export type UserRole = 'ADMIN' | 'MARKETING' | 'OPERATIONS';

export type Session = {
  userId: string;
  accountId: string;
  role: UserRole;
  expiresAt: Date;
};

export type ApiKeyScope =
  | 'read:customers'
  | 'write:customers'
  | 'read:campaigns'
  | 'write:campaigns'
  | 'read:analytics';
