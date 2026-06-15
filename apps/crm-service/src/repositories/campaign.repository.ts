import { PrismaClient, Campaign, Prisma } from '@prisma/client';

/**
 * Campaign Repository
 *
 * Encapsulates all database operations for the Campaign entity.
 * Supports state machine transitions and scheduled dispatch queries.
 */
export class CampaignRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Campaign | null> {
    return this.prisma.campaign.findUnique({
      where: { id },
      include: { stats: true, segment: true },
    });
  }

  async findMany(params: {
    accountId: string;
    status?: string;
    cursor?: string;
    limit?: number;
  }): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: {
        accountId: params.accountId,
        ...(params.status ? { status: params.status } : {}),
      },
      take: params.limit ?? 50,
      ...(params.cursor ? { skip: 1, cursor: { id: params.cursor } } : {}),
      orderBy: { createdAt: 'desc' },
      include: { stats: true },
    });
  }

  async findScheduled(before: Date): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: {
        status: 'DRAFT',
        scheduledAt: { lte: before },
      },
    });
  }

  async count(accountId: string, status?: string): Promise<number> {
    return this.prisma.campaign.count({
      where: { accountId, ...(status ? { status } : {}) },
    });
  }

  async create(data: Prisma.CampaignUncheckedCreateInput): Promise<Campaign> {
    return this.prisma.campaign.create({ data, include: { stats: true } });
  }

  async update(id: string, data: Prisma.CampaignUpdateInput): Promise<Campaign> {
    return this.prisma.campaign.update({ where: { id }, data, include: { stats: true } });
  }

  async updateStatus(id: string, status: string): Promise<Campaign> {
    return this.prisma.campaign.update({
      where: { id },
      data: {
        status,
        ...(status === 'COMPLETED' ? { completedAt: new Date() } : {}),
      },
      include: { stats: true },
    });
  }

  async delete(id: string): Promise<Campaign> {
    return this.prisma.campaign.delete({ where: { id } });
  }
}
