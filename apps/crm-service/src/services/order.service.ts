import { OrderRepository } from '../repositories/order.repository';
import { CustomerRepository } from '../repositories/customer.repository';

/**
 * Order Service Interface
 *
 * Encapsulates order domain operations: ingestion, linking to customers,
 * and triggering aggregate recomputation.
 */
export interface IOrderService {
  ingestOrders(accountId: string, data: Array<Record<string, unknown>>): Promise<{ processed: number; failed: number }>;
  createOrder(accountId: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  getOrderById(accountId: string, id: string): Promise<Record<string, unknown> | null>;
  getOrders(
    accountId: string,
    params: { customerId?: string; cursor?: string; limit?: number }
  ): Promise<{ orders: Record<string, unknown>[]; meta: { hasNextPage: boolean; nextCursor?: string; totalCount?: number } }>;
  getRevenue(accountId: string, params: { startDate?: Date; endDate?: Date }): Promise<{ totalRevenue: number; totalOrders: number; averageOrderValue: number }>;
  updateOrder(id: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  handleRefund(orderId: string, refundAmount: number): Promise<Record<string, unknown>>;
}

export class OrderService implements IOrderService {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly customerRepo: CustomerRepository
  ) {}

  async ingestOrders(
    _accountId: string,
    _data: Array<Record<string, unknown>>
  ): Promise<{ processed: number; failed: number }> {
    // TODO: Validate rows, enforce idempotency via (externalId, source),
    //       link to existing customers, enqueue aggregate recompute
    throw new Error('Not implemented');
  }

  async createOrder(
    accountId: string,
    data: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const externalId = String(data.externalId ?? '');
    const source = String(data.source ?? '');

    // Idempotency check
    const existing = await this.orderRepo.findByExternalId(externalId, source);
    if (existing) {
      return existing as Record<string, unknown>;
    }

    const orderData: Record<string, unknown> = {
      ...data,
      accountId,
    };

    const order = await this.orderRepo.create(orderData as any);

    // Update customer metrics if linked
    const customerId = data.customerId as string | undefined;
    if (customerId) {
      const customer = await this.customerRepo.findById(accountId, customerId);
      if (customer) {
        const totalLTV = (customer.totalLTV as any).toNumber() + (order.total as any).toNumber();
        const orderCount = customer.orderCount + 1;
        const averageOrderValue = totalLTV / orderCount;

        await this.customerRepo.update(customerId, {
          totalLTV,
          orderCount,
          averageOrderValue,
          lastOrderDate: new Date(),
        });
      }
    }

    return order as Record<string, unknown>;
  }

  async getOrderById(accountId: string, id: string): Promise<Record<string, unknown> | null> {
    const order = await this.orderRepo.findById(accountId, id);
    return order as Record<string, unknown> | null;
  }

  async getOrders(
    accountId: string,
    params: { customerId?: string; cursor?: string; limit?: number }
  ): Promise<{ orders: Record<string, unknown>[]; meta: { hasNextPage: boolean; nextCursor?: string; totalCount?: number } }> {
    const limit = params.limit ?? 20;
    const orders = await this.orderRepo.findMany({
      accountId,
      customerId: params.customerId,
      cursor: params.cursor,
      limit,
    });

    const totalCount = await this.orderRepo.count(accountId, params.customerId);
    const hasNextPage = orders.length > limit;

    if (hasNextPage) {
      orders.pop();
    }

    return {
      orders: orders as Record<string, unknown>[],
      meta: {
        hasNextPage,
        nextCursor: hasNextPage ? orders[orders.length - 1]?.id : undefined,
        totalCount,
      },
    };
  }

  async getRevenue(
    accountId: string,
    params: { startDate?: Date; endDate?: Date }
  ): Promise<{ totalRevenue: number; totalOrders: number; averageOrderValue: number }> {
    const aggregate = await this.orderRepo.aggregateRevenue(accountId, params.startDate, params.endDate);
    return {
      totalRevenue: aggregate._sum.total ?? 0,
      totalOrders: aggregate._count,
      averageOrderValue: aggregate._avg.total ?? 0,
    };
  }

  async updateOrder(
    id: string,
    _data: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    // TODO: Update order status, trigger downstream events
    void id;
    throw new Error('Not implemented');
  }

  async handleRefund(orderId: string, refundAmount: number): Promise<Record<string, unknown>> {
    // TODO: Update order status to 'refunded', decrement customer LTV
    void orderId;
    void refundAmount;
    throw new Error('Not implemented');
  }
}
