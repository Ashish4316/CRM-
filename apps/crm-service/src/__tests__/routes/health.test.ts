import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../../index';

describe('GET /health', () => {
  it('returns service status and timestamp', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'crm-service',
    });
    expect(res.body.timestamp).toBeDefined();
  });
});
