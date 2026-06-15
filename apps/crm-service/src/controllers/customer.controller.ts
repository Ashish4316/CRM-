import { Request, Response, NextFunction } from 'express';
import { ICustomerService } from '../services/customer.service';

/**
 * Customer Controller
 *
 * Thin wrapper around CustomerService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class CustomerController {
  constructor(private readonly customerService: ICustomerService) {}

  /**
   * POST /
   * Creates a new customer for the account.
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const data = (req as any).validatedBody;
      const result = await this.customerService.createCustomer(accountId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /
   * Lists customers for the account with optional pagination and search.
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const { cursor, limit, search } = (req as any).validatedQuery;
      const result = await this.customerService.getCustomers(accountId, {
        cursor,
        limit,
        search,
      });
      res.json({ data: result.customers, meta: result.meta });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id
   * Retrieves a customer by ID scoped to the account.
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const { id } = req.params;
      const result = await this.customerService.getCustomerById(accountId, id);
      if (!result) {
        res.status(404).json({ error: 'Customer not found' });
        return;
      }
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /:id
   * Updates a customer by ID.
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const data = req.body;
      const result = await this.customerService.updateCustomer(id, data);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /:id
   * Deletes a customer by ID.
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.customerService.deleteCustomer(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /bulk
   * Ingests multiple customers in bulk.
   */
  ingest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, data } = req.body;
      const result = await this.customerService.ingestCustomers(accountId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /import
   * Triggers CSV import (stub).
   */
  importCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // TODO: Implement CSV import logic
      res.status(501).json({ error: 'CSV import not implemented' });
    } catch (error) {
      next(error);
    }
  };
}