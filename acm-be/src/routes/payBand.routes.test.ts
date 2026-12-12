import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';

const mockTx = { id: 'tx-pay-band-http-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByPair = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountActiveEmployeesByPair = vi.fn();

const mockFindOrgLevelById = vi.fn();
const mockFindJobGroupById = vi.fn();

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

vi.mock('../repositories/payBand.repository', () => ({
  payBandRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByPair: (...args: unknown[]) => mockFindByPair(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countActiveEmployeesByPair: (...args: unknown[]) =>
      mockCountActiveEmployeesByPair(...args),
  },
}));

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findById: (...args: unknown[]) => mockFindOrgLevelById(...args),
  },
}));

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findById: (...args: unknown[]) => mockFindJobGroupById(...args),
  },
}));

import { createApp } from '../app';

const ORG_LEVEL_ID = '550e8400-e29b-41d4-a716-446655440001';
const JOB_GROUP_ID = '550e8400-e29b-41d4-a716-446655440002';
const PAY_BAND_ID = '550e8400-e29b-41d4-a716-446655440003';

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

function makePayBand(overrides: Partial<OrgLevelPayBand> = {}): OrgLevelPayBand {
  return {
    id: PAY_BAND_ID,
    orgLevelId: ORG_LEVEL_ID,
    jobGroupId: JOB_GROUP_ID,
    minBasePayUsd: '100000.00',
    midBasePayUsd: '125000.00',
    maxBasePayUsd: '150000.00',
    orgLevel: {
      id: ORG_LEVEL_ID,
      code: 'IC4',
      name: 'Senior Engineer',
      rankOrder: 4,
    },
    jobGroup: {
      id: JOB_GROUP_ID,
      code: 'ENG',
      name: 'Engineering',
    },
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as OrgLevelPayBand;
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
    .set('X-Forwarded-For', '10.10.0.1')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  return agent;
}

describe('Pay Bands API (/api/v1/pay-bands)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for unauthenticated requests', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/pay-bands');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/pay-bands returns pay bands and forwards filters', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindAll.mockResolvedValue([makePayBand()]);

    const res = await agent.get(
      `/api/v1/pay-bands?search=IC4&orgLevelId=${ORG_LEVEL_ID}&jobGroupId=${JOB_GROUP_ID}`
    );

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockFindAll).toHaveBeenCalledWith({
      search: 'IC4',
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      limit: 100,
      offset: 0,
    });
    expect(res.body.data.payBands).toHaveLength(1);
    expect(res.body.data.payBands[0].minBasePayUsd).toBe(100000);
  });

  it('GET /api/v1/pay-bands/:id returns 404 when pay band does not exist', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindById.mockResolvedValue(null);

    const res = await agent.get(`/api/v1/pay-bands/${PAY_BAND_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('PAY_BAND_NOT_FOUND');
  });

  it('POST /api/v1/pay-bands rejects invalid range ordering with 400 and allows flat bands with 201', async () => {
    const agent = await createAuthenticatedAgent();

    const invalidRes = await agent.post('/api/v1/pay-bands').send({
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      minBasePayUsd: 140000,
      midBasePayUsd: 125000,
      maxBasePayUsd: 150000,
    });
    expect(invalidRes.status).toBe(400);

    mockFindOrgLevelById.mockResolvedValue({ id: ORG_LEVEL_ID });
    mockFindJobGroupById.mockResolvedValue({ id: JOB_GROUP_ID });
    mockFindByPair.mockResolvedValue(null);
    mockCreate.mockResolvedValue(
      makePayBand({
        minBasePayUsd: '100000.00',
        midBasePayUsd: '100000.00',
        maxBasePayUsd: '100000.00',
      })
    );

    const flatRes = await agent.post('/api/v1/pay-bands').send({
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      minBasePayUsd: 100000,
      midBasePayUsd: 100000,
      maxBasePayUsd: 100000,
    });
    expect(flatRes.status).toBe(201);
    expect(flatRes.body.data.payBand.minBasePayUsd).toBe(100000);
  });

  it('POST /api/v1/pay-bands returns 409 when (orgLevelId, jobGroupId) pair already exists', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindOrgLevelById.mockResolvedValue({ id: ORG_LEVEL_ID });
    mockFindJobGroupById.mockResolvedValue({ id: JOB_GROUP_ID });
    mockFindByPair.mockResolvedValue(makePayBand());

    const res = await agent.post('/api/v1/pay-bands').send({
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      minBasePayUsd: 100000,
      midBasePayUsd: 125000,
      maxBasePayUsd: 150000,
    });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PAY_BAND_CONFLICT');
  });

  it('PATCH /api/v1/pay-bands/:id rejects immutable composite keys with 400 and updates valid ranges', async () => {
    const agent = await createAuthenticatedAgent();

    const immutableRes = await agent.patch(`/api/v1/pay-bands/${PAY_BAND_ID}`).send({
      orgLevelId: ORG_LEVEL_ID,
      minBasePayUsd: 110000,
    });
    expect(immutableRes.status).toBe(400);

    mockFindById.mockResolvedValue(makePayBand());
    mockUpdate.mockResolvedValue(makePayBand({ minBasePayUsd: '110000.00' }));

    const validRes = await agent.patch(`/api/v1/pay-bands/${PAY_BAND_ID}`).send({
      minBasePayUsd: 110000,
    });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.payBand.minBasePayUsd).toBe(110000);
  });

  it('DELETE /api/v1/pay-bands/:id returns 409 when ACTIVE employees exist and 200 when none exist', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindById.mockResolvedValue(makePayBand());
    mockCountActiveEmployeesByPair.mockResolvedValue(3);

    const blockedRes = await agent.delete(`/api/v1/pay-bands/${PAY_BAND_ID}`);
    expect(blockedRes.status).toBe(409);
    expect(blockedRes.body.code).toBe('PAY_BAND_IN_USE');

    mockCountActiveEmployeesByPair.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    const okRes = await agent.delete(`/api/v1/pay-bands/${PAY_BAND_ID}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
  });
});
