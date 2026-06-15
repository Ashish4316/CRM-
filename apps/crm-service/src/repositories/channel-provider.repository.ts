import { PrismaClient, ChannelProvider, Prisma } from '@prisma/client';

/**
 * ChannelProvider Repository
 *
 * Encapsulates all database operations for the ChannelProvider entity.
 * Supports per-account provider configuration and default provider lookup.
 */
export class ChannelProviderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<ChannelProvider | null> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async findMany(params: {
    accountId: string;
    name?: string;
  }): Promise<ChannelProvider[]> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async findDefault(accountId: string, channel: string): Promise<ChannelProvider | null> {
    // TODO: Implement with Prisma - lookup provider marked as isDefault for channel
    throw new Error('Not implemented');
  }

  async create(data: Prisma.ChannelProviderCreateInput): Promise<ChannelProvider> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async update(id: string, data: Prisma.ChannelProviderUpdateInput): Promise<ChannelProvider> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async delete(id: string): Promise<ChannelProvider> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }
}