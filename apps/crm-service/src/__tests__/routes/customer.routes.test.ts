import { describe, it, expect, vi, beforeAll } from 'vitest';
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

describe('Customer Routes', () => {
  it('POST /api/v1/customers returns 201 with created customer', async () => {
    const res = await request(app)
      .post('/api/v1/customers')
      .send({ email: 'alice@example.com', firstName: 'Alice' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.email).toBe('alice@example.com');
  });

  it('GET /api/v1/customers returns 200 with a paginated list', async () => {
    const res = await request(app)
      .get('/api/v1/customers')
      .query({ limit: 10 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
    expect(res.body.meta).toHaveProperty('hasNextPage');
  });

  it('GET /api/v1/customers?search=alice returns 200 with matching results', async () => {
    const res = await request(app)
      .get('/api/v1/customers')
      .query({ search: 'alice', limit: 10 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
  });

  it('GET /api/v1/customers/:id returns 200 for an existing customer', async () => {
    // First create a customer to have a known ID
    const createRes = await request(app)
      .post('/api/v1/customers')
      .send({ email: 'bob@example.com', firstName: 'Bob' });

    const customerId = createRes.body.data.id;

    const res = await request(app)
      .get(`/api/v1/customers/${customerId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(customerId);
  });

  it('GET /api/v1/customers/:id returns 404 for a non-existent customer', async () => {
    const res = await request(app)
      .get('/api/v1/customers/00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
  });
});
