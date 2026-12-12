import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Currency } from '../models/Currency';
import { HrEmployee } from '../models/HrEmployee';
import { Location } from '../models/Location';

const mockTx = { id: 'tx-http-loc-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCountry = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountEmployeeReferences = vi.fn();
const mockCurrencyFindByCode = vi.fn();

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

vi.mock('../repositories/location.repository', () => ({
  locationRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCountry: (...args: unknown[]) => mockFindByCountry(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findByCode: (...args: unknown[]) => mockCurrencyFindByCode(...args),
  },
}));

import { createApp } from '../app';

const VALID_UUID = '550e8400-e29b-41d4-a716-446655440020';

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

function makeLocation(overrides: Partial<Location> = {}): Location {
  return {
    id: VALID_UUID,
    country: 'India',
    payMultiplier: '0.4500',
    currencyCode: 'INR',
    currency: {
      code: 'INR',
      name: 'Indian Rupee',
      symbol: '₹',
      usdExchangeRate: '83.500000',
    } as Currency,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as Location;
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
    .set('X-Forwarded-For', '10.10.0.4')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  return agent;
}

describe('Locations API (/api/v1/locations)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for unauthenticated requests', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/locations');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/locations returns eager-loaded currency and forwards search query', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindAll.mockResolvedValue([makeLocation()]);

    const res = await agent.get('/api/v1/locations?search=%20INR%20');

    expect(res.status).toBe(200);
    expect(mockFindAll).toHaveBeenCalledWith('INR', 100, 0);
    expect(res.body.data.locations[0].currency).toEqual({
      code: 'INR',
      name: 'Indian Rupee',
      symbol: '₹',
      usdExchangeRate: 83.5,
    });
  });

  it('POST /api/v1/locations validates payload, rejects duplicate country (409) and unknown currency (400)', async () => {
    const agent = await createAuthenticatedAgent();

    const badMultiplier = await agent.post('/api/v1/locations').send({
      country: 'India',
      payMultiplier: 0,
      currencyCode: 'INR',
    });
    expect(badMultiplier.status).toBe(400);

    mockFindByCountry.mockResolvedValue(makeLocation());
    const dupRes = await agent.post('/api/v1/locations').send({
      country: 'India',
      payMultiplier: 0.45,
      currencyCode: 'INR',
    });
    expect(dupRes.status).toBe(409);

    mockFindByCountry.mockResolvedValue(null);
    mockCurrencyFindByCode.mockResolvedValue(null);
    const badCurrency = await agent.post('/api/v1/locations').send({
      country: 'Japan',
      payMultiplier: 0.9,
      currencyCode: 'JPY',
    });
    expect(badCurrency.status).toBe(400);
    expect(badCurrency.body.code).toBe('INVALID_CURRENCY_CODE');

    mockCurrencyFindByCode.mockResolvedValue({ code: 'INR' } as Currency);
    mockCreate.mockResolvedValue(makeLocation());
    const createdRes = await agent.post('/api/v1/locations').send({
      country: 'India',
      payMultiplier: 0.45,
      currencyCode: 'inr',
    });
    expect(createdRes.status).toBe(201);
    expect(createdRes.body.data.location.payMultiplier).toBe(0.45);
  });

  it('PATCH /api/v1/locations/:id updates location and rejects empty body', async () => {
    const agent = await createAuthenticatedAgent();

    const emptyRes = await agent.patch(`/api/v1/locations/${VALID_UUID}`).send({});
    expect(emptyRes.status).toBe(400);

    const existing = makeLocation();
    mockFindById.mockResolvedValue(existing);
    mockUpdate.mockResolvedValue(makeLocation({ payMultiplier: '0.5000' }));

    const okRes = await agent
      .patch(`/api/v1/locations/${VALID_UUID}`)
      .send({ payMultiplier: 0.5 });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.location.payMultiplier).toBe(0.5);
  });

  it('DELETE /api/v1/locations/:id blocks in-use deletion with 409 and deletes when unreferenced', async () => {
    const agent = await createAuthenticatedAgent();
    const existing = makeLocation();
    mockFindById.mockResolvedValue(existing);
    mockCountEmployeeReferences.mockResolvedValue(2);

    const blockedRes = await agent.delete(`/api/v1/locations/${VALID_UUID}`);
    expect(blockedRes.status).toBe(409);
    expect(blockedRes.body.code).toBe('LOCATION_IN_USE');

    mockCountEmployeeReferences.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    const okRes = await agent.delete(`/api/v1/locations/${VALID_UUID}`);
    expect(okRes.status).toBe(200);
    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
