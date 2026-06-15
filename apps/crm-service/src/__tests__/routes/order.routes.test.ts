import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

// Mock authentication middleware before any route imports
vi.mock('../../middlewares/auth.middleware', () => ({
  authenticate: (req: any, _res: any, next: any) => {
    req.accountId = 'test-account-id';
    req.userId = 'test-user-id';
    req.role = 'ADMIN';
    next();
  },
}));

// Now import the app — routes will use the mocked authenticate
import { app } from '../../index';

describe('Order Routes', () => {
  it('POST /api/v1/orders returns 201 with created order', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send({
        externalId: 'SHOPIFY-001',
        source: 'shopify',
        status: 'paid',
        total: 99.99,
        currency: 'USD',
        lineItems: [
          { productId: 'p1', sku: 'SKU-1', name: 'Widget', qty: 1, unitPrice: 99.99, total: 99.99 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.externalId).toBe('SHOPIFY-001');
  });

  it('GET /api/v1/orders returns 200 with a paginated list', async () => {
    const res = await request(app)
      .get('/api/v1/orders')
      .query({ limit: 10 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
    expect(res.body.meta).toHaveProperty('hasNextPage');
  });

  it('GET /api/v1/orders returns 200 with customerId filter', async () => {
    const res = await request(app)
      .get('/api/v1/orders')
      .query({ customerId: 'cust-1', limit: 10 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
  });

  it('GET /api/v1/orders/revenue returns 200 with aggregated metrics', async () => {
    const res = await request(app)
      .get('/api/v1/orders/revenue')
      .query({ startDate: '2024-01-01', endDate: '2024-12-31' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('totalRevenue');
    expect(res.body.data).toHaveProperty('totalOrders');
    expect(res.body.data).toHaveProperty('averageOrderValue');
  });

  it('GET /api/v1/orders/:id returns 200 for an existing order', async () => {
    const createRes = await request(app)
      .post('/api/v1/orders')
      .send({
        externalId: 'SHOPIFY-002',
        source: 'shopify',
        status: 'paid',
        total: 49.99,
        currency: 'USD',
        lineItems: [
          { productId: 'p2', sku: 'SKU-2', name: 'Gadget', qty: 1, unitPrice: 49.99, total: 49.99 },
        ],
      });

    const orderId = createRes.body.data.id;

    const res = await request(app).get(`/api/v1/orders/${orderId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(orderId);
  });

  it('GET /api/v1/orders/:id returns 404 for a non-existent order', async () => {
    const res = await request(app)
      .get('/api/v1/orders/00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
  });
});
