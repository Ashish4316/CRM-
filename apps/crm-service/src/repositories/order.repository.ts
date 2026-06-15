import { PrismaClient, Order, Prisma } from '@prisma/client';

/**
 * Order Repository
 *
 * Encapsulates all database operations for the Order entity.
 * Supports idempotent ingestion via (externalId, source) composite key.
 */
export class OrderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(accountId: string, id: string): Promise<Order | null> {
    return this.prisma.order.findFirst({
      where: { id, accountId },
    });
  }

  async findByExternalId(externalId: string, source: string): Promise<Order | null> {
    return this.prisma.order.findUnique({
      where: { externalId_source: { externalId, source } },
    });
  }

  async findMany(params: {
    accountId: string;
    customerId?: string;
    cursor?: string;
    limit?: number;
    orderBy?: Prisma.OrderOrderByWithRelationInput;
  }): Promise<Order[]> {
    const { accountId, customerId, cursor, limit = 20, orderBy } = params;
    const where: Prisma.OrderWhereInput = { accountId };
    if (customerId) {
      where.customerId = customerId;
    }
    const take = limit + 1;

    const options: Prisma.OrderFindManyArgs = {
      where,
      take,
      orderBy: orderBy ?? { createdAt: 'desc' },
    };

    if (cursor) {
      options.cursor = { id: cursor };
      options.skip = 1;
    }

    return this.prisma.order.findMany(options);
  }

  async count(accountId: string, customerId?: string): Promise<number> {
    const where: Prisma.OrderWhereInput = { accountId };
    if (customerId) {
      where.customerId = customerId;
    }
    return this.prisma.order.count({ where });
  }

  async create(data: Prisma.OrderCreateInput): Promise<Order> {
    return this.prisma.order.create({ data });
  }

  async createMany(data: Prisma.OrderCreateManyInput[]): Promise<Prisma.BatchPayload> {
    return this.prisma.order.createMany({ data });
  }

  async update(id: string, data: Prisma.OrderUpdateInput): Promise<Order> {
    // TODO: Implement with Prisma
    void id;
    void data;
    throw new Error('Not implemented');
  }

  async delete(id: string): Promise<Order> {
    // TODO: Implement with Prisma
    void id;
    throw new Error('Not implemented');
  }

  async aggregateRevenue(
    accountId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<{ _sum: { total: number | null }; _count: number; _avg: { total: number | null } }> {
    const where: Prisma.OrderWhereInput = { accountId };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const result = await this.prisma.order.aggregate({
      where,
      _sum: { total: true },
      _count: true,
      _avg: { total: true },
    });

    return {
      _sum: { total: result._sum.total ? result._sum.total.toNumber() : null },
      _count: result._count,
      _avg: { total: result._avg.total ? result._avg.total.toNumber() : null },
    };
  }
}
