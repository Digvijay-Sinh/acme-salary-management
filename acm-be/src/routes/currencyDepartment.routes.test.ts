import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { HrEmployee } from '../models/HrEmployee';

const mockTx = { id: 'tx-http-cd-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockCurrencyFindAll = vi.fn();
const mockCurrencyFindByCode = vi.fn();
const mockCurrencyUpdateRate = vi.fn();
const mockDepartmentFindAll = vi.fn();

vi.mock('../config/database', () => ({
  checkDatabaseHealth: vi.fn().mockResolvedValue(true),
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/hrEmployee.repository', () => ({
  hrEmployeeRepository: {
    findByEmail: (...args: unknown[]) => mockHrFindByEmail(...args),
    findActiveById: (...args: unknown[]) => mockHrFindActiveById(...args),
    updateLastLogin: (...args: unknown[]) => mockHrUpdateLastLogin(...args),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findAll: (...args: unknown[]) => mockCurrencyFindAll(...args),
    findByCode: (...args: unknown[]) => mockCurrencyFindByCode(...args),
    updateExchangeRate: (...args: unknown[]) => mockCurrencyUpdateRate(...args),
  },
}));

vi.mock('../repositories/department.repository', () => ({
  departmentRepository: {
    findAll: (...args: unknown[]) => mockDepartmentFindAll(...args),
  },
}));

import { createApp } from '../app';

function makeHrEmployee(): HrEmployee {
  return {
    id: 'hr-uuid-1',
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash: hashPasswordSync('AcmeHr2026!'),
    isActive: true,
    lastLoginAt: null,
  } as HrEmployee;
}

async function createAuthenticatedAgent() {
  const hr = makeHrEmployee();
  mockHrFindByEmail.mockResolvedValue(hr);
  mockHrFindActiveById.mockResolvedValue(hr);
  mockHrUpdateLastLogin.mockResolvedValue(undefined);

  const app = createApp();
  const agent = request.agent(app);

  await agent
    .post('/api/v1/auth/login')
    .set('X-Forwarded-For', '10.10.0.3')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  return agent;
}

describe('Currencies & Departments API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires authentication for /api/v1/currencies and /api/v1/departments', async () => {
    const app = createApp();

    const curRes = await request(app).get('/api/v1/currencies');
    expect(curRes.status).toBe(401);

    const deptRes = await request(app).get('/api/v1/departments');
    expect(deptRes.status).toBe(401);
  });

  it('GET /api/v1/currencies returns currencies ordered by code ASC', async () => {
    const agent = await createAuthenticatedAgent();
    mockCurrencyFindAll.mockResolvedValue([
      {
        code: 'GBP',
        name: 'British Pound',
        symbol: '£',
        usdExchangeRate: '0.790000',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      } as Currency,
      {
        code: 'USD',
        name: 'US Dollar',
        symbol: '$',
        usdExchangeRate: '1.000000',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      } as Currency,
    ]);

    const res = await agent.get('/api/v1/currencies');

    expect(res.status).toBe(200);
    expect(res.body.data.currencies).toHaveLength(2);
    expect(res.body.data.currencies[0].usdExchangeRate).toBe(0.79);
  });

  it('PATCH /api/v1/currencies/:code updates non-USD rate and keeps USD locked to 1.000000', async () => {
    const agent = await createAuthenticatedAgent();

    const usdRes = await agent
      .patch('/api/v1/currencies/usd')
      .send({ usdExchangeRate: 1.2 });
    expect(usdRes.status).toBe(400);
    expect(usdRes.body.code).toBe('CURRENCY_USD_LOCKED');

    const existing = {
      code: 'INR',
      name: 'Indian Rupee',
      symbol: '₹',
      usdExchangeRate: '83.500000',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    } as Currency;
    mockCurrencyFindByCode.mockResolvedValue(existing);
    mockCurrencyUpdateRate.mockResolvedValue({
      ...existing,
      usdExchangeRate: '84.250000',
    } as Currency);

    const okRes = await agent
      .patch('/api/v1/currencies/inr')
      .send({ usdExchangeRate: 84.25 });

    expect(okRes.status).toBe(200);
    expect(mockCurrencyUpdateRate).toHaveBeenCalledWith(existing, '84.250000', mockTx);
    expect(okRes.body.data.currency.usdExchangeRate).toBe(84.25);
  });

  it('GET /api/v1/departments returns departments ordered by name ASC', async () => {
    const agent = await createAuthenticatedAgent();
    mockDepartmentFindAll.mockResolvedValue([
      {
        id: 'dept-1',
        code: 'DES',
        name: 'Design',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      } as Department,
      {
        id: 'dept-2',
        code: 'ENG',
        name: 'Engineering',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      } as Department,
    ]);

    const res = await agent.get('/api/v1/departments');

    expect(res.status).toBe(200);
    expect(res.body.data.departments).toHaveLength(2);
    expect(res.body.data.departments[0].name).toBe('Design');
  });
});
