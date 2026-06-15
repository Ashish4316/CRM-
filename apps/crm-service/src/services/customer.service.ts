import { CustomerRepository } from '../repositories/customer.repository';
import { sha256, normalizePhone } from '@xeno/utils';
import { ValidationError } from '../middlewares/error.middleware';

/**
 * Customer Service Interface
 *
 * Encapsulates customer domain operations: ingestion, deduplication,
 * profile management, and LTV aggregate maintenance.
 */
export interface ICustomerService {
  ingestCustomers(accountId: string, data: Array<Record<string, unknown>>): Promise<{ processed: number; failed: number }>;
  createCustomer(accountId: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  getCustomerById(accountId: string, id: string): Promise<Record<string, unknown> | null>;
  getCustomers(
    accountId: string,
    params: { cursor?: string; limit?: number; search?: string }
  ): Promise<{ customers: Record<string, unknown>[]; meta: { hasNextPage: boolean; nextCursor?: string; totalCount?: number } }>;
  getCustomerOrders(customerId: string): Promise<Record<string, unknown>[]>;
  getCustomerCommunications(customerId: string): Promise<Record<string, unknown>[]>;
  updateCustomer(id: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  deleteCustomer(id: string): Promise<void>;
  recomputeLTV(customerId: string): Promise<Record<string, unknown>>;
}

export class CustomerService implements ICustomerService {
  constructor(private readonly customerRepo: CustomerRepository) {}

  async ingestCustomers(
    _accountId: string,
    _data: Array<Record<string, unknown>>
  ): Promise<{ processed: number; failed: number }> {
    // TODO: Validate rows, deduplicate via emailHash / phoneNormalized,
    //       insert valid rows, enqueue failed rows to DLQ
    throw new Error('Not implemented');
  }

  async createCustomer(
    accountId: string,
    data: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const email = typeof data.email === 'string' ? data.email.toLowerCase().trim() : undefined;
    const phone = typeof data.phone === 'string' ? data.phone : undefined;
    const firstName = typeof data.firstName === 'string' ? data.firstName : undefined;
    const lastName = typeof data.lastName === 'string' ? data.lastName : undefined;
    const timezone = typeof data.timezone === 'string' ? data.timezone : 'UTC';

    let emailHash: string | undefined;
    if (email) {
      emailHash = await sha256(email);
      const existing = await this.customerRepo.findByEmailHash(emailHash);
      if (existing) {
        throw new ValidationError('Customer with this email already exists');
      }
    }

    let phoneNormalized: string | undefined;
    if (phone) {
      const normalized = normalizePhone(phone);
      if (!normalized) {
        throw new ValidationError('Invalid phone number format');
      }
      phoneNormalized = normalized;
      const existing = await this.customerRepo.findByPhoneNormalized(phoneNormalized);
      if (existing) {
        throw new ValidationError('Customer with this phone number already exists');
      }
    }

    const customer = await this.customerRepo.create({
      accountId,
      email,
      emailHash,
      phone,
      phoneNormalized,
      firstName,
      lastName,
      timezone,
    });

    return customer as Record<string, unknown>;
  }

  async getCustomerById(accountId: string, id: string): Promise<Record<string, unknown> | null> {
    const customer = await this.customerRepo.findById(accountId, id);
    return customer as Record<string, unknown> | null;
  }

  async getCustomers(
    accountId: string,
    params: { cursor?: string; limit?: number; search?: string }
  ): Promise<{ customers: Record<string, unknown>[]; meta: { hasNextPage: boolean; nextCursor?: string; totalCount?: number } }> {
    const limit = params.limit ?? 20;
    const customers = await this.customerRepo.findMany({
      accountId,
      cursor: params.cursor,
      limit,
      search: params.search,
    });

    const totalCount = await this.customerRepo.count(accountId, params.search);
    const hasNextPage = customers.length > limit;

    if (hasNextPage) {
      customers.pop();
    }

    return {
      customers: customers as Record<string, unknown>[],
      meta: {
        hasNextPage,
        nextCursor: hasNextPage ? customers[customers.length - 1]?.id : undefined,
        totalCount,
      },
    };
  }

  async getCustomerOrders(customerId: string): Promise<Record<string, unknown>[]> {
    // TODO: Fetch orders linked to customer
    void customerId;
    throw new Error('Not implemented');
  }

  async getCustomerCommunications(customerId: string): Promise<Record<string, unknown>[]> {
    // TODO: Fetch communication history for customer
    void customerId;
    throw new Error('Not implemented');
  }

  async updateCustomer(
    id: string,
    _data: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    // TODO: Update customer fields, recompute hash if email/phone changed
    void id;
    throw new Error('Not implemented');
  }

  async deleteCustomer(id: string): Promise<void> {
    // TODO: Soft-delete or hard-delete customer (determined by GDPR policy)
    void id;
    throw new Error('Not implemented');
  }

  async recomputeLTV(customerId: string): Promise<Record<string, unknown>> {
    // TODO: Trigger LTV recomputation via BullMQ worker or direct compute
    void customerId;
    throw new Error('Not implemented');
  }
}
