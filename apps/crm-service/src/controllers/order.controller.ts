import { Request, Response, NextFunction } from 'express';
import { IOrderService } from '../services/order.service';

/**
 * Order Controller
 *
 * Thin wrapper around OrderService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class OrderController {
  constructor(private readonly orderService: IOrderService) {}

  /**
   * POST /
   * Creates a new order for the account.
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const data = (req as any).validatedBody;
      const result = await this.orderService.createOrder(accountId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /
   * Lists orders for the account with optional filtering and pagination.
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const { customerId, cursor, limit } = (req as any).validatedQuery;
      const result = await this.orderService.getOrders(accountId, {
        customerId,
        cursor,
        limit,
      });
      res.json({ data: result.orders, meta: result.meta });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /revenue
   * Returns revenue aggregation for the account.
   */
  revenue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const { startDate, endDate } = (req as any).validatedQuery;
      const result = await this.orderService.getRevenue(accountId, { startDate, endDate });
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id
   * Retrieves an order by ID scoped to the account.
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = req.accountId!;
      const { id } = req.params;
      const result = await this.orderService.getOrderById(accountId, id);
      if (!result) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /bulk
   * Ingests multiple orders in bulk.
   */
  ingestBulk = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, data } = req.body;
      const result = await this.orderService.ingestOrders(accountId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/refund
   * Handles a refund for an order.
   */
  handleRefund = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { refundAmount } = req.body;
      const result = await this.orderService.handleRefund(id, refundAmount);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };
}