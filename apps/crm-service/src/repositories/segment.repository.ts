import { PrismaClient, Segment, Prisma } from '@prisma/client';

/**
 * Segment Repository
 *
 * Encapsulates all database operations for the Segment entity.
 * Supports AI-generated and rule-based segment definitions stored as JSONB.
 */
export class SegmentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Segment | null> {
    return this.prisma.segment.findUnique({ where: { id } });
  }

  async findMany(params: {
    accountId: string;
    limit?: number;
    offset?: number;
  }): Promise<Segment[]> {
    return this.prisma.segment.findMany({
      where: { accountId: params.accountId },
      take: params.limit || 50,
      skip: params.offset || 0,
      orderBy: { createdAt: 'desc' }
    });
  }

  async count(accountId: string): Promise<number> {
    return this.prisma.segment.count({ where: { accountId } });
  }

  async create(data: Prisma.SegmentUncheckedCreateInput): Promise<Segment> {
    return this.prisma.segment.create({ data });
  }

  async update(id: string, data: Prisma.SegmentUpdateInput): Promise<Segment> {
    return this.prisma.segment.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Segment> {
    // Prisma will throw if there are dependent campaigns due to RESTRICT policy
    return this.prisma.segment.delete({ where: { id } });
  }

  async incrementVersion(id: string): Promise<Segment> {
    return this.prisma.segment.update({
      where: { id },
      data: { version: { increment: 1 } }
    });
  }
}

