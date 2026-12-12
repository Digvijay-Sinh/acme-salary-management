import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';

const mockFindByEmail = vi.fn();
const mockFindActiveById = vi.fn();
const mockUpdateLastLogin = vi.fn();

vi.mock('../config/database', () => ({
  checkDatabaseHealth: vi.fn().mockResolvedValue(true),
}));

vi.mock('../repositories/hrEmployee.repository', () => ({
  hrEmployeeRepository: {
    findByEmail: (...args: unknown[]) => mockFindByEmail(...args),
    findActiveById: (...args: unknown[]) => mockFindActiveById(...args),
    updateLastLogin: (...args: unknown[]) => mockUpdateLastLogin(...args),
  },
}));

import { createApp } from '../app';

function makeHrEmployee(overrides: Partial<HrEmployee> = {}): HrEmployee {
  return {
    id: 'hr-uuid-1',
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash: hashPasswordSync('AcmeHr2026!'),
    isActive: true,
    lastLoginAt: null,
    ...overrides,
  } as HrEmployee;
}

describe('Auth API (/api/v1/auth)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/auth/login validates email and password', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/auth/login sets HttpOnly cookies and returns HR user on valid credentials', async () => {
    const hr = makeHrEmployee();
    mockFindByEmail.mockResolvedValue(hr);
    mockUpdateLastLogin.mockResolvedValue(undefined);

    const app = createApp();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '10.0.0.1')
      .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('maya.lin@acme.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('accessToken=') && c.includes('HttpOnly'))).toBe(
      true
    );
    expect(setCookies.some((c) => c.startsWith('refreshToken=') && c.includes('HttpOnly'))).toBe(
      true
    );
  });

  it('GET /api/v1/auth/me returns 401 when unauthenticated', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/auth/me returns current HR user with valid access cookie', async () => {
    const hr = makeHrEmployee();
    mockFindByEmail.mockResolvedValue(hr);
    mockFindActiveById.mockResolvedValue(hr);
    mockUpdateLastLogin.mockResolvedValue(undefined);

    const app = createApp();
    const agent = request.agent(app);

    await agent
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '10.0.0.2')
      .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.fullName).toBe('Maya Lin');
  });

  it('POST /api/v1/auth/refresh issues new access cookie and POST /logout clears cookies', async () => {
    const hr = makeHrEmployee();
    mockFindByEmail.mockResolvedValue(hr);
    mockFindActiveById.mockResolvedValue(hr);
    mockUpdateLastLogin.mockResolvedValue(undefined);

    const app = createApp();
    const agent = request.agent(app);

    await agent
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '10.0.0.3')
      .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

    const refreshRes = await agent.post('/api/v1/auth/refresh');
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.user.email).toBe('maya.lin@acme.com');

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get('/api/v1/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });

  it('POST /api/v1/auth/refresh returns 401 and clears cookies when refresh token is missing', async () => {
    const app = createApp();
    const res = await request(app).post('/api/v1/auth/refresh');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    const setCookies = (res.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
    expect(setCookies.some((c) => c.startsWith('accessToken=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('refreshToken=;'))).toBe(true);
  });

  it('POST /api/v1/auth/login returns 429 after exceeding rate limit', async () => {
    mockFindByEmail.mockResolvedValue(null);
    const app = createApp();

    // Previous tests in this suite already sent 4 requests to /login from 127.0.0.1,
    // so send up to 6 more to reach the 10-request limit, then verify the 11th returns 429.
    let blockedRes: request.Response | null = null;
    for (let i = 0; i < 11; i++) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'maya.lin@acme.com', password: 'wrong' });
      if (res.status === 429) {
        blockedRes = res;
        break;
      }
      expect(res.status).toBe(401);
    }

    expect(blockedRes).not.toBeNull();
    expect(blockedRes!.status).toBe(429);
    expect(blockedRes!.body.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
