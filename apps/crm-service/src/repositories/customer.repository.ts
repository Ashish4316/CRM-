import { PrismaClient, Customer, Prisma } from '@prisma/client';

/**
 * Customer Repository
 *
 * Encapsulates all database operations for the Customer entity.
 * Implements deduplication-aware writes and LTV aggregate queries.
 */
export class CustomerRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private buildWhere(
    accountId: string,
    search?: string
  ): Prisma.CustomerWhereInput {
    const where: Prisma.CustomerWhereInput = { accountId };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  async findById(accountId: string, id: string): Promise<Customer | null> {
    return this.prisma.customer.findFirst({
      where: { id, accountId },
    });
  }

  async findByEmailHash(emailHash: string): Promise<Customer | null> {
    return this.prisma.customer.findUnique({
      where: { emailHash },
    });
  }

  async findByPhoneNormalized(phoneNormalized: string): Promise<Customer | null> {
    return this.prisma.customer.findUnique({
      where: { phoneNormalized },
    });
  }

  async findMany(params: {
    accountId: string;
    cursor?: string;
    limit?: number;
    search?: string;
    orderBy?: Prisma.CustomerOrderByWithRelationInput;
  }): Promise<Customer[]> {
    const { accountId, cursor, limit = 20, search, orderBy } = params;
    const where = this.buildWhere(accountId, search);
    const take = limit + 1;

    const options: Prisma.CustomerFindManyArgs = {
      where,
      take,
      orderBy: orderBy ?? { createdAt: 'desc' },
    };

    if (cursor) {
      options.cursor = { id: cursor };
      options.skip = 1;
    }

    return this.prisma.customer.findMany(options);
  }

  async count(accountId: string, search?: string): Promise<number> {
    const where = this.buildWhere(accountId, search);
    return this.prisma.customer.count({ where });
  }

  async create(data: Prisma.CustomerCreateInput): Promise<Customer> {
    return this.prisma.customer.create({ data });
  }

  async createMany(data: Prisma.CustomerCreateManyInput[]): Promise<Prisma.BatchPayload> {
    return this.prisma.customer.createMany({ data });
  }

  async update(id: string, data: Prisma.CustomerUpdateInput): Promise<Customer> {
    return this.prisma.customer.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Customer> {
    // TODO: Implement with Prisma
    void id;
    throw new Error('Not implemented');
  }

  async updateLTV(customerId: string): Promise<Customer> {
    // TODO: Recompute totalLTV, orderCount, averageOrderValue from Order table
    throw new Error('Not implemented');
  }
}
