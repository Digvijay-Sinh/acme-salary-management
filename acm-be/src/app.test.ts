import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mockCheckDatabaseHealth = vi.fn();

vi.mock('./config/database', () => ({
  checkDatabaseHealth: () => mockCheckDatabaseHealth(),
}));

import { createApp } from './app';

describe('Express App API', () => {
  beforeEach(() => {
    mockCheckDatabaseHealth.mockReset();
  });

  describe('GET /health', () => {
    it('returns 200 when database is connected', async () => {
      mockCheckDatabaseHealth.mockResolvedValue(true);
      const app = createApp();

      const res = await request(app).get('/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('healthy');
      expect(res.body.data.database).toBe('connected');
    });

    it('returns 503 when database is disconnected', async () => {
      mockCheckDatabaseHealth.mockResolvedValue(false);
      const app = createApp();

      const res = await request(app).get('/health');

      expect(res.status).toBe(503);
      expect(res.body.data.status).toBe('degraded');
      expect(res.body.data.database).toBe('disconnected');
    });
  });

  describe('Unknown routes', () => {
    it('returns 404 for unknown endpoints', async () => {
      const app = createApp();
      const res = await request(app).get('/api/does-not-exist');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
