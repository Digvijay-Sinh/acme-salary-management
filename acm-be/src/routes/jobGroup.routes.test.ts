import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';
import { JobGroup } from '../models/JobGroup';

const mockTx = { id: 'tx-http-jg-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCode = vi.fn();
const mockFindByName = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountPayBandReferences = vi.fn();
const mockCountEmployeeReferences = vi.fn();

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

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    findByName: (...args: unknown[]) => mockFindByName(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countPayBandReferences: (...args: unknown[]) => mockCountPayBandReferences(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

import { createApp } from '../app';

const VALID_UUID = '550e8400-e29b-41d4-a716-446655440010';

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

function makeJobGroup(overrides: Partial<JobGroup> = {}): JobGroup {
  return {
    id: VALID_UUID,
    code: 'ENG',
    name: 'Engineering',
    description: 'Software engineering roles',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as JobGroup;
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
    .set('X-Forwarded-For', '10.10.0.2')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  return agent;
}

describe('Job Groups API (/api/v1/job-groups)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for unauthenticated requests', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/job-groups');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/job-groups returns job groups and forwards search query', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindAll.mockResolvedValue([
      makeJobGroup({ code: 'DES', name: 'Design' }),
      makeJobGroup({ id: '660e8400-e29b-41d4-a716-446655440011', code: 'ENG', name: 'Engineering' }),
    ]);

    const res = await agent.get('/api/v1/job-groups?search=%20ENG%20');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockFindAll).toHaveBeenCalledWith('ENG', 100, 0);
    expect(res.body.data.jobGroups).toHaveLength(2);
  });

  it('GET /api/v1/job-groups/:id returns 404 when not found and 400 for invalid UUID', async () => {
    const agent = await createAuthenticatedAgent();

    const invalidRes = await agent.get('/api/v1/job-groups/not-a-uuid');
    expect(invalidRes.status).toBe(400);

    mockFindById.mockResolvedValue(null);
    const missingRes = await agent.get(`/api/v1/job-groups/${VALID_UUID}`);
    expect(missingRes.status).toBe(404);
  });

  it('POST /api/v1/job-groups rejects unknown fields with 400', async () => {
    const agent = await createAuthenticatedAgent();

    const res = await agent.post('/api/v1/job-groups').send({
      code: 'ENG',
      name: 'Engineering',
      unknownField: 'nope',
    });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/job-groups creates record and rejects duplicate code or name with 409', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindByCode.mockResolvedValue(null);
    mockFindByName.mockResolvedValue(null);
    mockCreate.mockResolvedValue(makeJobGroup({ code: 'ENG', name: 'Engineering' }));

    const createdRes = await agent.post('/api/v1/job-groups').send({
      code: 'eng',
      name: 'Engineering',
      description: 'Software engineering roles',
    });

    expect(createdRes.status).toBe(201);
    expect(createdRes.body.data.jobGroup.code).toBe('ENG');

    mockFindByCode.mockResolvedValue(makeJobGroup());
    const dupCodeRes = await agent.post('/api/v1/job-groups').send({
      code: 'ENG',
      name: 'Platform',
    });
    expect(dupCodeRes.status).toBe(409);

    mockFindByCode.mockResolvedValue(null);
    mockFindByName.mockResolvedValue(makeJobGroup());
    const dupNameRes = await agent.post('/api/v1/job-groups').send({
      code: 'PLAT',
      name: 'Engineering',
    });
    expect(dupNameRes.status).toBe(409);
  });

  it('PATCH /api/v1/job-groups/:id updates record and rejects empty body or duplicate name', async () => {
    const agent = await createAuthenticatedAgent();

    const emptyRes = await agent.patch(`/api/v1/job-groups/${VALID_UUID}`).send({});
    expect(emptyRes.status).toBe(400);

    const existing = makeJobGroup();
    mockFindById.mockResolvedValue(existing);
    mockFindByName.mockResolvedValue(makeJobGroup({ id: 'other-id', name: 'Product' }));

    const conflictRes = await agent
      .patch(`/api/v1/job-groups/${VALID_UUID}`)
      .send({ name: 'Product' });
    expect(conflictRes.status).toBe(409);

    mockFindByName.mockResolvedValue(null);
    mockUpdate.mockResolvedValue(makeJobGroup({ name: 'Core Engineering' }));

    const okRes = await agent
      .patch(`/api/v1/job-groups/${VALID_UUID}`)
      .send({ name: 'Core Engineering' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.jobGroup.name).toBe('Core Engineering');
  });

  it('DELETE /api/v1/job-groups/:id blocks in-use deletion with 409 and deletes when unreferenced', async () => {
    const agent = await createAuthenticatedAgent();
    const existing = makeJobGroup();
    mockFindById.mockResolvedValue(existing);
    mockCountPayBandReferences.mockResolvedValue(1);
    mockCountEmployeeReferences.mockResolvedValue(2);

    const blockedRes = await agent.delete(`/api/v1/job-groups/${VALID_UUID}`);
    expect(blockedRes.status).toBe(409);
    expect(blockedRes.body.code).toBe('JOB_GROUP_IN_USE');

    mockCountPayBandReferences.mockResolvedValue(0);
    mockCountEmployeeReferences.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    const okRes = await agent.delete(`/api/v1/job-groups/${VALID_UUID}`);
    expect(okRes.status).toBe(200);
    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
