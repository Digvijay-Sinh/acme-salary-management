import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();
const mockGetKpis = vi.fn();
const mockGetRecentSalaryChanges = vi.fn();

vi.mock('../config/database', () => ({
  checkDatabaseHealth: vi.fn().mockResolvedValue(true),
  sequelize: {
    transaction: vi.fn(),
  },
}));

vi.mock('../repositories/hrEmployee.repository', () => ({
  hrEmployeeRepository: {
    findByEmail: (...args: unknown[]) => mockHrFindByEmail(...args),
    findActiveById: (...args: unknown[]) => mockHrFindActiveById(...args),
    updateLastLogin: (...args: unknown[]) => mockHrUpdateLastLogin(...args),
  },
}));

vi.mock('../repositories/dashboard.repository', () => ({
  dashboardRepository: {
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
    getRecentSalaryChanges: (...args: unknown[]) =>
      mockGetRecentSalaryChanges(...args),
  },
}));

import { createApp } from '../app';

const HR_ID_1 = '550e8400-e29b-41d4-a716-446655440001';

function makeHrEmployee(): HrEmployee {
  return {
    id: HR_ID_1,
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash: bcrypt.hashSync('AcmeHr2026!', 4),
    isActive: true,
    lastLoginAt: null,
  } as HrEmployee;
}

async function loginAndGetCookie(app: ReturnType<typeof createApp>): Promise<string[]> {
  const hrUser = makeHrEmployee();
  mockHrFindByEmail.mockResolvedValue(hrUser);
  mockHrUpdateLastLogin.mockResolvedValue(undefined);
  mockHrFindActiveById.mockResolvedValue(hrUser);

  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  return loginRes.headers['set-cookie'] as unknown as string[];
}

describe('GET /api/v1/dashboard', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/v1/dashboard');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(mockGetKpis).not.toHaveBeenCalled();
  });

  it('returns dashboard KPIs when authenticated without filters', async () => {
    const cookies = await loginAndGetCookie(app);
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 10000,
      salariedHeadcount: 9950,
      totalYearlyPayCostUsd: '842500000.00',
      averageTotalPayUsd: '84673.37',
      medianTotalPayUsd: '76400.00',
      belowBandCount: 312,
      aboveBandCount: 184,
      withinBandCount: 9454,
      bottomCount: 2269,
      middleCount: 5105,
      topCount: 2080,
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 142,
      netCostDeltaUsd: '1842000.00',
    });

    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      kpis: {
        totalHeadcount: 10000,
        salariedHeadcount: 9950,
        totalYearlyPayCostUsd: 842500000,
        averageTotalPayUsd: 84673.37,
        medianTotalPayUsd: 76400,
        belowBandCount: 312,
        aboveBandCount: 184,
        withinBandCount: 9454,
      },
      bandThirds: {
        bottomCount: 2269,
        middleCount: 5105,
        topCount: 2080,
        totalWithinCount: 9454,
      },
      recentSalaryChanges: {
        changeCount: 142,
        netCostDeltaUsd: 1842000,
        windowDays: 30,
      },
    });
    expect(mockGetKpis).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
  });

  it('forwards optional country, department, and orgLevel filters', async () => {
    const cookies = await loginAndGetCookie(app);
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 420,
      salariedHeadcount: 418,
      totalYearlyPayCostUsd: '35000000.00',
      averageTotalPayUsd: '83732.06',
      medianTotalPayUsd: '81000.00',
      belowBandCount: 14,
      aboveBandCount: 9,
      withinBandCount: 395,
      bottomCount: 100,
      middleCount: 200,
      topCount: 95,
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 8,
      netCostDeltaUsd: '64000.00',
    });

    const res = await request(app)
      .get('/api/v1/dashboard')
      .query({ country: 'India', department: 'ENG', orgLevel: 'P3' })
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(mockGetKpis).toHaveBeenCalledWith({
      country: 'India',
      department: 'ENG',
      orgLevel: 'P3',
    });
    expect(mockGetRecentSalaryChanges).toHaveBeenCalledWith({
      country: 'India',
      department: 'ENG',
      orgLevel: 'P3',
    });
  });

  it('strips unknown query parameters and returns 400 for invalid filter length', async () => {
    const cookies = await loginAndGetCookie(app);
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 0,
      salariedHeadcount: 0,
      totalYearlyPayCostUsd: 0,
      averageTotalPayUsd: 0,
      medianTotalPayUsd: 0,
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 0,
      bottomCount: 0,
      middleCount: 0,
      topCount: 0,
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 0,
      netCostDeltaUsd: 0,
    });

    const strippedRes = await request(app)
      .get('/api/v1/dashboard')
      .query({ unknownParam: 'foo' })
      .set('Cookie', cookies);

    expect(strippedRes.status).toBe(200);
    expect(mockGetKpis).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });

    vi.clearAllMocks();

    const invalidRes = await request(app)
      .get('/api/v1/dashboard')
      .query({ country: 'x'.repeat(121) })
      .set('Cookie', cookies);

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.success).toBe(false);
    expect(mockGetKpis).not.toHaveBeenCalled();
  });
});
