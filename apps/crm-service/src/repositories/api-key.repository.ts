import { PrismaClient, ApiKey, Prisma } from '@prisma/client';

/**
 * ApiKey Repository
 *
 * Encapsulates all database operations for the ApiKey entity.
 * Supports key lookup by hash and account-based querying.
 */
export class ApiKeyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<ApiKey | null> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    // TODO: Implement with Prisma - lookup by SHA256 hash of key
    throw new Error('Not implemented');
  }

  async findMany(accountId: string): Promise<ApiKey[]> {
    // TODO: Implement with Prisma
    void accountId;
    throw new Error('Not implemented');
  }

  async create(data: Prisma.ApiKeyCreateInput): Promise<ApiKey> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async update(id: string, data: Prisma.ApiKeyUpdateInput): Promise<ApiKey> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }

  async delete(id: string): Promise<ApiKey> {
    // TODO: Implement with Prisma
    throw new Error('Not implemented');
  }
}