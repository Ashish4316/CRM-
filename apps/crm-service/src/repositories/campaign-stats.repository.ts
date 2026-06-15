import { PrismaClient, CampaignStats, Prisma } from '@prisma/client';

/**
 * CampaignStats Repository
 *
 * Encapsulates all database operations for the denormalized CampaignStats entity.
 * Updated atomically via increment operations for concurrent event processing.
 */
export class CampaignStatsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByCampaignId(campaignId: string): Promise<CampaignStats | null> {
    return this.prisma.campaignStats.findUnique({ where: { campaignId } });
  }

  async findMany(params: { accountId: string }): Promise<CampaignStats[]> {
    // CampaignStats has no accountId — join via campaign
    return this.prisma.campaignStats.findMany({
      where: { campaign: { accountId: params.accountId } },
    });
  }

  async create(data: Prisma.CampaignStatsUncheckedCreateInput): Promise<CampaignStats> {
    return this.prisma.campaignStats.create({ data });
  }

  async incrementSent(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, sentCount: amount },
      update: { sentCount: { increment: amount } },
    });
  }

  async incrementDelivered(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, deliveredCount: amount },
      update: { deliveredCount: { increment: amount } },
    });
  }

  async incrementOpened(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, openCount: amount },
      update: { openCount: { increment: amount } },
    });
  }

  async incrementClicked(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, clickCount: amount },
      update: { clickCount: { increment: amount } },
    });
  }

  async incrementBounced(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, bounceCount: amount },
      update: { bounceCount: { increment: amount } },
    });
  }

  async incrementFailed(campaignId: string, amount = 1): Promise<CampaignStats> {
    return this.prisma.campaignStats.upsert({
      where: { campaignId },
      create: { campaignId, failedCount: amount },
      update: { failedCount: { increment: amount } },
    });
  }

  async addRevenue(campaignId: string, amount: number): Promise<CampaignStats> {
    return this.prisma.campaignStats.update({
      where: { campaignId },
      data: { revenueAttributed: { increment: amount } },
    });
  }

  async updateRevenue(campaignId: string, revenue: number): Promise<CampaignStats> {
    return this.prisma.campaignStats.update({
      where: { campaignId },
      data: { revenueAttributed: revenue },
    });
  }

  async delete(campaignId: string): Promise<CampaignStats> {
    return this.prisma.campaignStats.delete({ where: { campaignId } });
  }
}
