import { CustomerRepository } from '../repositories/customer.repository';
import { OrderRepository } from '../repositories/order.repository';

/**
 * Ingestion Service Interface
 *
 * Encapsulates bulk ingestion operations: CSV parsing, webhook handling,
 * validation, deduplication, and progress tracking.
 */
export interface IIngestionService {
  ingestCustomersFromCsv(accountId: string, csvBuffer: Buffer, jobId: string): Promise<void>;
  ingestCustomersFromApi(accountId: string, data: Array<Record<string, unknown>>, jobId: string): Promise<void>;
  ingestOrdersFromWebhook(accountId: string, payload: Record<string, unknown>): Promise<void>;
  getJobStatus(jobId: string): Promise<Record<string, unknown> | null>;
  replayFailedRows(jobId: string): Promise<void>;
}

export class IngestionService implements IIngestionService {
  constructor(
    private readonly customerRepo: CustomerRepository,
    private readonly orderRepo: OrderRepository
  ) {}

  async ingestCustomersFromCsv(
    _accountId: string,
    _csvBuffer: Buffer,
    _jobId: string
  ): Promise<void> {
    // TODO: Parse CSV, validate rows, deduplicate, batch insert via Prisma,
    //       report progress via SSE or polling endpoint
    void _csvBuffer;
    throw new Error('Not implemented');
  }

  async ingestCustomersFromApi(
    _accountId: string,
    _data: Array<Record<string, unknown>>,
    _jobId: string
  ): Promise<void> {
    // TODO: Validate rows, deduplicate, batch insert, report progress
    throw new Error('Not implemented');
  }

  async ingestOrdersFromWebhook(
    _accountId: string,
    _payload: Record<string, unknown>
  ): Promise<void> {
    // TODO: Validate payload, enforce idempotency via externalId + source,
    //       create or update order, link to customer, trigger LTV recompute
    throw new Error('Not implemented');
  }

  async getJobStatus(_jobId: string): Promise<Record<string, unknown> | null> {
    // TODO: Read CustomerImportJob by ID, return progress + errors
    throw new Error('Not implemented');
  }

  async replayFailedRows(_jobId: string): Promise<void> {
    // TODO: Read DLQ for job, fix/re-validate rows, attempt re-insert
    throw new Error('Not implemented');
  }
}
