import { CampaignRepository } from '../repositories/campaign.repository';
import { CampaignStatsRepository } from '../repositories/campaign-stats.repository';
import { SegmentRepository } from '../repositories/segment.repository';
import { SegmentEngine } from '../lib/segment-engine';
import { dispatchQueue } from '../lib/queue';
import { prisma } from '../lib/prisma';
import { createCampaignSchema, updateCampaignSchema, CampaignStatus } from '../validators/campaign.validator';
import { AppError, NotFoundError, ValidationError } from '../middlewares/error.middleware';

// ─── Status machine ────────────────────────────────────────────────────────────
const VALID_TRANSITIONS: Record<string, CampaignStatus[]> = {
  DRAFT:     ['RUNNING', 'CANCELLED'],
  RUNNING:   ['PAUSED', 'COMPLETED', 'CANCELLED'],
  PAUSED:    ['RUNNING', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

function assertTransition(current: string, next: CampaignStatus): void {
  const allowed = VALID_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw new AppError(
      'INVALID_STATE_TRANSITION',
      `Cannot transition campaign from ${current} to ${next}`,
      409
    );
  }
}

// ─── Dispatch job payload ──────────────────────────────────────────────────────
interface DispatchJob {
  campaignId: string;
  customerId: string;
  channel: string;
  message: string;
  accountId: string;
}

import { Campaign } from '@prisma/client';

// ─── Interface ────────────────────────────────────────────────────────────────
export interface ICampaignService {
  createCampaign(data: Record<string, unknown>): Promise<Campaign>;
  getCampaignById(id: string): Promise<Campaign | null>;
  getCampaigns(accountId: string, status?: string): Promise<Campaign[]>;
  launchCampaign(id: string): Promise<Campaign>;
  pauseCampaign(id: string): Promise<Campaign>;
  resumeCampaign(id: string): Promise<Campaign>;
  cancelCampaign(id: string): Promise<Campaign>;
  scheduleDispatch(): Promise<void>;
}

// ─── Service ──────────────────────────────────────────────────────────────────
export class CampaignService implements ICampaignService {
  constructor(
    private readonly campaignRepo: CampaignRepository,
    private readonly statsRepo: CampaignStatsRepository,
    private readonly segmentRepo: SegmentRepository = new SegmentRepository(prisma)
  ) {}

  // ── Create ────────────────────────────────────────────────────────────────

  async createCampaign(data: Record<string, unknown>): Promise<Campaign> {
    const parsed = createCampaignSchema.safeParse(data);
    if (!parsed.success) {
      const details = parsed.error.errors.map((e) => ({
        field: e.path.join('.'),
        issue: e.message,
      }));
      throw new ValidationError('Invalid campaign data', details);
    }

    const { accountId, name, segmentId, channel, message, scheduledAt } = parsed.data;

    // Verify segment exists and belongs to this account
    const segment = await this.segmentRepo.findById(segmentId);
    if (!segment || segment.accountId !== accountId) {
      throw new NotFoundError('Segment');
    }

    const campaign = await this.campaignRepo.create({
      accountId,
      name,
      segmentId,
      message,
      channels: channel,    // channel has been normalised to array by Zod transform
      status: 'DRAFT',
      ...(scheduledAt ? { scheduledAt } : {}),
    });

    // Create the empty stats row so dashboard queries always find it
    await this.statsRepo.create({ campaignId: campaign.id });

    return campaign;
  }

  // ── Read ──────────────────────────────────────────────────────────────────

  async getCampaignById(id: string): Promise<Campaign | null> {
    return this.campaignRepo.findById(id);
  }

  async getCampaigns(
    accountId: string,
    status?: string
  ): Promise<Campaign[]> {
    return this.campaignRepo.findMany({ accountId, status });
  }

  // ── Launch ────────────────────────────────────────────────────────────────

  /**
   * Launches a DRAFT campaign:
   *  1. Validates state transition DRAFT → RUNNING
   *  2. Evaluates the segment to find matching customers
   *  3. Enqueues one BullMQ dispatch job per customer × channel
   *  4. Transitions campaign to RUNNING
   *  5. If audience is empty, immediately marks COMPLETED
   */
  async launchCampaign(id: string): Promise<Campaign> {
    const campaign = await this._findOrFail(id);
    assertTransition(campaign.status as string, 'RUNNING');

    // Evaluate segment audience
    const segment = await this.segmentRepo.findById(campaign.segmentId as string);
    if (!segment) throw new NotFoundError('Segment');

    const where = SegmentEngine.buildWhereClause(
      campaign.accountId as string,
      segment.rulesJson
    );
    // Transition to RUNNING before enqueueing so the state is consistent
    await this.campaignRepo.updateStatus(id, 'RUNNING');

    let totalCustomers = 0;
    const BATCH = 1000;
    let cursor: string | undefined;
    const channels = campaign.channels as ('EMAIL' | 'SMS')[];
    const { randomUUID } = await import('crypto');

    while (true) {
      const customers = await prisma.customer.findMany({
        where,
        select: { id: true, email: true, phone: true },
        orderBy: { id: 'asc' },
        take: BATCH,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });

      if (customers.length === 0) break;
      totalCustomers += customers.length;

      // Create Communication records
      const communicationsWithIds = customers.flatMap((c) =>
        channels.map((ch) => ({
          id: randomUUID(),
          accountId: campaign.accountId as string,
          campaignId: id,
          customerId: c.id,
          channel: ch,
          body: campaign.message as string,
          provider: 'SYSTEM',
          status: 'QUEUED',
        }))
      );

      // Bulk insert the communications
      await prisma.communication.createMany({
        data: communicationsWithIds,
      });

      // Enqueue one job per communication
      const jobs = communicationsWithIds.map((c) => {
        const customer = customers.find((cust) => cust.id === c.customerId);
        return {
          communicationId: c.id,
          campaignId: c.campaignId,
          customerId: c.customerId,
          accountId: c.accountId,
          channel: c.channel,
          message: c.body,
          recipientEmail: customer?.email ?? undefined,
          recipientPhone: customer?.phone ?? undefined,
        };
      });

      // BullMQ bulk add
      await dispatchQueue.addBulk(
        jobs.map((job) => ({
          name: `dispatch:${id}:${job.customerId}:${job.channel}`,
          data: job,
          opts: {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: { count: 1000 },
            removeOnFail: false,
          },
        }))
      );

      cursor = customers[customers.length - 1].id;
    }

    if (totalCustomers === 0) {
      // No audience — skip directly to COMPLETED
      return this.campaignRepo.updateStatus(id, 'COMPLETED');
    }

    return this.campaignRepo.findById(id) as Promise<Campaign>;
  }

  // ── Pause / Resume / Cancel ───────────────────────────────────────────────

  async pauseCampaign(id: string): Promise<Campaign> {
    const campaign = await this._findOrFail(id);
    assertTransition(campaign.status as string, 'PAUSED');
    return this.campaignRepo.updateStatus(id, 'PAUSED');
  }

  async resumeCampaign(id: string): Promise<Campaign> {
    const campaign = await this._findOrFail(id);
    assertTransition(campaign.status as string, 'RUNNING');
    return this.campaignRepo.updateStatus(id, 'RUNNING');
  }

  async cancelCampaign(id: string): Promise<Campaign> {
    const campaign = await this._findOrFail(id);
    assertTransition(campaign.status as string, 'CANCELLED');
    return this.campaignRepo.updateStatus(id, 'CANCELLED');
  }

  // ── Scheduled dispatch cron ───────────────────────────────────────────────

  async scheduleDispatch(): Promise<void> {
    const due = await this.campaignRepo.findScheduled(new Date());
    
    // SC-3: Limit concurrency to avoid saturating DB connections
    const CONCURRENCY = 5;
    for (let i = 0; i < due.length; i += CONCURRENCY) {
      const chunk = due.slice(i, i + CONCURRENCY);
      await Promise.all(chunk.map((c) => this.launchCampaign(c.id)));
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private async _findOrFail(id: string) {
    const campaign = await this.campaignRepo.findById(id);
    if (!campaign) throw new NotFoundError('Campaign');
    return campaign;
  }
}
