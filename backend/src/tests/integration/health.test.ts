import request from 'supertest';
import { jest } from '@jest/globals';
import type { RowDataPacket } from 'mysql2';
import { pool } from '../../infrastructure/db/pool.js';
import { createApp } from '../../app.js';

describe('Health & Metrics', () => {
  const app = createApp();

  beforeEach(() => {
    jest.spyOn(pool, 'execute').mockImplementation(async () => [
      [{ result: 1 } as RowDataPacket],
      [],
    ]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('GET /health returns process and dependency details', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok' });
    expect(res.body.timestamp).toBeDefined();
    expect(Number.isNaN(Date.parse(res.body.startedAt))).toBe(false);
    expect(res.body.uptimeSeconds).toEqual(expect.any(Number));
    expect(res.body.runtime.nodeVersion).toEqual(expect.any(String));
    expect(res.body.process.memoryUsageBytes.heapUsed).toEqual(expect.any(Number));
    expect(res.body.dependencies.database).toMatchObject({ status: 'ok' });
  });

  it('GET /health/ready returns 503 when the database is unavailable', async () => {
    jest.spyOn(pool, 'execute').mockRejectedValueOnce(new Error('database unavailable'));

    const res = await request(app).get('/health/ready');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('degraded');
    expect(res.body.dependencies.database.status).toBe('error');
  });

  it('GET /metrics returns 200 and uptime', async () => {
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.body.uptime).toBeDefined();
    expect(res.body.memory).toBeDefined();
    expect(res.body.timestamp).toBeDefined();
  });
});
