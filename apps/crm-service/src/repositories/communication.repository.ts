import { PrismaClient, Communication, Prisma } from '@prisma/client';

/**
 * Communication Repository
 *
 * Encapsulates all database operations for the Communication (Message) entity.
 * Supports per-campaign status counts and customer communication history.
 */
export class CommunicationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Communication | null> {
    return this.prisma.communication.findUnique({ where: { id } });
  }

  async findMany(params: {
    campaignId?: string;
    customerId?: string;
    accountId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<Communication[]> {
    const where: Prisma.CommunicationWhereInput = {};
    if (params.campaignId) where.campaignId = params.campaignId;
    if (params.customerId) where.customerId = params.customerId;
    if (params.accountId) where.accountId = params.accountId;
    if (params.status) where.status = params.status;

    return this.prisma.communication.findMany({
      where,
      take: params.limit ?? 50,
      skip: params.offset ?? 0,
      orderBy: { createdAt: 'desc' },
    });
  }

  async countByStatus(campaignId: string): Promise<Record<string, number>> {
    const counts = await this.prisma.communication.groupBy({
      by: ['status'],
      where: { campaignId },
      _count: { status: true },
    });

    const result: Record<string, number> = {};
    for (const row of counts) {
      result[row.status] = row._count.status;
    }
    return result;
  }

  async create(data: Prisma.CommunicationUncheckedCreateInput): Promise<Communication> {
    return this.prisma.communication.create({ data });
  }

  async createMany(data: Prisma.CommunicationUncheckedCreateInput[]): Promise<Prisma.BatchPayload> {
    return this.prisma.communication.createMany({ data });
  }

  async update(id: string, data: Prisma.CommunicationUncheckedUpdateInput): Promise<Communication> {
    return this.prisma.communication.update({ where: { id }, data });
  }

  async updateProviderMessageId(id: string, providerMessageId: string): Promise<Communication> {
    return this.prisma.communication.update({
      where: { id },
      data: { providerMessageId },
    });
  }

  async delete(id: string): Promise<Communication> {
    return this.prisma.communication.delete({ where: { id } });
  }
}
