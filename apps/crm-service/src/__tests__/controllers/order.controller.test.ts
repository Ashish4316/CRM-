import { describe, it, expect, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { OrderController } from '../../controllers/order.controller';
import { IOrderService } from '../../services/order.service';

function mockReq({
  body = {},
  query = {},
  params = {},
  accountId = 'acc-1',
  validatedBody,
  validatedQuery,
}: {
  body?: Record<string, unknown>;
  query?: Record<string, unknown>;
  params?: Record<string, unknown>;
  accountId?: string;
  validatedBody?: Record<string, unknown>;
  validatedQuery?: Record<string, unknown>;
} = {}): Request {
  const req = {} as Request;
  req.body = body;
  req.query = query;
  req.params = params;
  req.accountId = accountId;
  (req as any).validatedBody = validatedBody ?? body;
  (req as any).validatedQuery = validatedQuery ?? query;
  return req;
}

function mockRes(): Response {
  const res = {} as Response;
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  res.send = vi.fn().mockReturnValue(res);
  return res;
}

function mockNext(): NextFunction {
  return vi.fn() as unknown as NextFunction;
}

describe('OrderController', () => {
  it('creates an order and returns 201', async () => {
    const service: IOrderService = {
      createOrder: vi.fn().mockResolvedValue({ id: 'ord-1', total: 100 }),
      getOrders: vi.fn(),
      getOrderById: vi.fn(),
      getRevenue: vi.fn(),
      ingestOrders: vi.fn(),
      updateOrder: vi.fn(),
      handleRefund: vi.fn(),
    };

    const controller = new OrderController(service);
    const req = mockReq({ validatedBody: { externalId: 'EXT-1', source: 'shopify', total: 100 } });
    const res = mockRes();
    const next = mockNext();

    await controller.create(req, res, next);

    expect(service.createOrder).toHaveBeenCalledWith('acc-1', { externalId: 'EXT-1', source: 'shopify', total: 100 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ data: { id: 'ord-1', total: 100 } });
  });

  it('lists orders with pagination meta and returns 200', async () => {
    const service: IOrderService = {
      createOrder: vi.fn(),
      getOrders: vi.fn().mockResolvedValue({
        orders: [{ id: 'ord-1' }],
        meta: { hasNextPage: false, totalCount: 1 },
      }),
      getOrderById: vi.fn(),
      getRevenue: vi.fn(),
      ingestOrders: vi.fn(),
      updateOrder: vi.fn(),
      handleRefund: vi.fn(),
    };

    const controller = new OrderController(service);
    const req = mockReq({ validatedQuery: { limit: 20, customerId: 'cust-1' } });
    const res = mockRes();
    const next = mockNext();

    await controller.list(req, res, next);

    expect(service.getOrders).toHaveBeenCalledWith('acc-1', { limit: 20, customerId: 'cust-1' });
    expect(res.json).toHaveBeenCalledWith({
      data: [{ id: 'ord-1' }],
      meta: { hasNextPage: false, totalCount: 1 },
    });
  });

  it('returns revenue aggregation and returns 200', async () => {
    const service: IOrderService = {
      createOrder: vi.fn(),
      getOrders: vi.fn(),
      getOrderById: vi.fn(),
      getRevenue: vi.fn().mockResolvedValue({ totalRevenue: 1000, totalOrders: 5, averageOrderValue: 200 }),
      ingestOrders: vi.fn(),
      updateOrder: vi.fn(),
      handleRefund: vi.fn(),
    };

    const controller = new OrderController(service);
    const req = mockReq({ validatedQuery: { startDate: new Date('2024-01-01'), endDate: new Date('2024-12-31') } });
    const res = mockRes();
    const next = mockNext();

    await controller.revenue(req, res, next);

    expect(service.getRevenue).toHaveBeenCalledWith('acc-1', { startDate: new Date('2024-01-01'), endDate: new Date('2024-12-31') });
    expect(res.json).toHaveBeenCalledWith({ data: { totalRevenue: 1000, totalOrders: 5, averageOrderValue: 200 } });
  });

  it('returns an order by id and returns 200', async () => {
    const service: IOrderService = {
      createOrder: vi.fn(),
      getOrders: vi.fn(),
      getOrderById: vi.fn().mockResolvedValue({ id: 'ord-1', total: 100 }),
      getRevenue: vi.fn(),
      ingestOrders: vi.fn(),
      updateOrder: vi.fn(),
      handleRefund: vi.fn(),
    };

    const controller = new OrderController(service);
    const req = mockReq({ params: { id: 'ord-1' } });
    const res = mockRes();
    const next = mockNext();

    await controller.getById(req, res, next);

    expect(service.getOrderById).toHaveBeenCalledWith('acc-1', 'ord-1');
    expect(res.json).toHaveBeenCalledWith({ data: { id: 'ord-1', total: 100 } });
  });

  it('returns 404 when order is not found', async () => {
    const service: IOrderService = {
      createOrder: vi.fn(),
      getOrders: vi.fn(),
      getOrderById: vi.fn().mockResolvedValue(null),
      getRevenue: vi.fn(),
      ingestOrders: vi.fn(),
      updateOrder: vi.fn(),
      handleRefund: vi.fn(),
    };

    const controller = new OrderController(service);
    const req = mockReq({ params: { id: 'missing-id' } });
    const res = mockRes();
    const next = mockNext();

    await controller.getById(req, res, next);

    expect(service.getOrderById).toHaveBeenCalledWith('acc-1', 'missing-id');
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
