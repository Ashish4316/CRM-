import { describe, it, expect, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { CustomerController } from '../../controllers/customer.controller';
import { ICustomerService } from '../../services/customer.service';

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

describe('CustomerController', () => {
  it('creates a customer and returns 201', async () => {
    const service: ICustomerService = {
      createCustomer: vi.fn().mockResolvedValue({ id: 'cust-1', email: 'john@example.com' }),
      getCustomers: vi.fn(),
      getCustomerById: vi.fn(),
      ingestCustomers: vi.fn(),
      getCustomerOrders: vi.fn(),
      getCustomerCommunications: vi.fn(),
      updateCustomer: vi.fn(),
      deleteCustomer: vi.fn(),
      recomputeLTV: vi.fn(),
    };

    const controller = new CustomerController(service);
    const req = mockReq({ validatedBody: { email: 'john@example.com', firstName: 'John' } });
    const res = mockRes();
    const next = mockNext();

    await controller.create(req, res, next);

    expect(service.createCustomer).toHaveBeenCalledWith('acc-1', { email: 'john@example.com', firstName: 'John' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ data: { id: 'cust-1', email: 'john@example.com' } });
  });

  it('lists customers with pagination meta and returns 200', async () => {
    const service: ICustomerService = {
      createCustomer: vi.fn(),
      getCustomers: vi.fn().mockResolvedValue({
        customers: [{ id: 'cust-1' }],
        meta: { hasNextPage: false, totalCount: 1 },
      }),
      getCustomerById: vi.fn(),
      ingestCustomers: vi.fn(),
      getCustomerOrders: vi.fn(),
      getCustomerCommunications: vi.fn(),
      updateCustomer: vi.fn(),
      deleteCustomer: vi.fn(),
      recomputeLTV: vi.fn(),
    };

    const controller = new CustomerController(service);
    const req = mockReq({ validatedQuery: { limit: 20, search: 'john' } });
    const res = mockRes();
    const next = mockNext();

    await controller.list(req, res, next);

    expect(service.getCustomers).toHaveBeenCalledWith('acc-1', { limit: 20, search: 'john' });
    expect(res.json).toHaveBeenCalledWith({
      data: [{ id: 'cust-1' }],
      meta: { hasNextPage: false, totalCount: 1 },
    });
  });

  it('returns a customer by id and returns 200', async () => {
    const service: ICustomerService = {
      createCustomer: vi.fn(),
      getCustomers: vi.fn(),
      getCustomerById: vi.fn().mockResolvedValue({ id: 'cust-1', email: 'john@example.com' }),
      ingestCustomers: vi.fn(),
      getCustomerOrders: vi.fn(),
      getCustomerCommunications: vi.fn(),
      updateCustomer: vi.fn(),
      deleteCustomer: vi.fn(),
      recomputeLTV: vi.fn(),
    };

    const controller = new CustomerController(service);
    const req = mockReq({ params: { id: 'cust-1' } });
    const res = mockRes();
    const next = mockNext();

    await controller.getById(req, res, next);

    expect(service.getCustomerById).toHaveBeenCalledWith('acc-1', 'cust-1');
    expect(res.json).toHaveBeenCalledWith({ data: { id: 'cust-1', email: 'john@example.com' } });
  });

  it('returns 404 when customer is not found', async () => {
    const service: ICustomerService = {
      createCustomer: vi.fn(),
      getCustomers: vi.fn(),
      getCustomerById: vi.fn().mockResolvedValue(null),
      ingestCustomers: vi.fn(),
      getCustomerOrders: vi.fn(),
      getCustomerCommunications: vi.fn(),
      updateCustomer: vi.fn(),
      deleteCustomer: vi.fn(),
      recomputeLTV: vi.fn(),
    };

    const controller = new CustomerController(service);
    const req = mockReq({ params: { id: 'missing-id' } });
    const res = mockRes();
    const next = mockNext();

    await controller.getById(req, res, next);

    expect(service.getCustomerById).toHaveBeenCalledWith('acc-1', 'missing-id');
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
