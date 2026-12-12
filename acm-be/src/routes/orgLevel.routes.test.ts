import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';
import { OrgLevel } from '../models/OrgLevel';

const mockTx = { id: 'tx-http-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCode = vi.fn();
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

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countPayBandReferences: (...args: unknown[]) => mockCountPayBandReferences(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

import { createApp } from '../app';

const VALID_UUID = '550e8400-e29b-41d4-a716-446655440000';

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

function makeOrgLevel(overrides: Partial<OrgLevel> = {}): OrgLevel {
  return {
    id: VALID_UUID,
    code: 'IC4',
    name: 'Senior Engineer',
    rankOrder: 4,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as OrgLevel;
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

describe('Org Levels API (/api/v1/org-levels)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for unauthenticated requests', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/org-levels');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/org-levels returns ordered org levels and forwards search query', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindAll.mockResolvedValue([
      makeOrgLevel({ code: 'IC4', rankOrder: 4 }),
      makeOrgLevel({ id: '660e8400-e29b-41d4-a716-446655440001', code: 'M4', rankOrder: 4 }),
    ]);

    const res = await agent.get('/api/v1/org-levels?search=%20IC4%20');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockFindAll).toHaveBeenCalledWith('IC4', 100, 0);
    expect(res.body.data.orgLevels).toHaveLength(2);
  });

  it('GET /api/v1/org-levels/:id returns 404 when not found and 400 for invalid UUID', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindById.mockResolvedValue(null);

    const invalidRes = await agent.get('/api/v1/org-levels/not-a-uuid');
    expect(invalidRes.status).toBe(400);

    const missingRes = await agent.get(`/api/v1/org-levels/${VALID_UUID}`);
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.code).toBe('ORG_LEVEL_NOT_FOUND');
  });

  it('POST /api/v1/org-levels rejects unknown fields and invalid values with 400', async () => {
    const agent = await createAuthenticatedAgent();

    const unknownRes = await agent
      .post('/api/v1/org-levels')
      .send({ code: 'IC4', name: 'Senior', rankOrder: 4, extra: 'bad' });
    expect(unknownRes.status).toBe(400);
    expect(unknownRes.body.code).toBe('VALIDATION_ERROR');

    const invalidRankRes = await agent
      .post('/api/v1/org-levels')
      .send({ code: 'IC4', name: 'Senior', rankOrder: 0 });
    expect(invalidRankRes.status).toBe(400);
  });

  it('POST /api/v1/org-levels creates record transactionally and rejects duplicate code with 409', async () => {
    const agent = await createAuthenticatedAgent();
    mockFindByCode.mockResolvedValueOnce(null);
    mockCreate.mockResolvedValue(makeOrgLevel());

    const createRes = await agent
      .post('/api/v1/org-levels')
      .send({ code: ' ic4 ', name: ' Senior Engineer ', rankOrder: 4 });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.orgLevel.code).toBe('IC4');
    expect(mockCreate).toHaveBeenCalledWith(
      { code: 'IC4', name: 'Senior Engineer', rankOrder: 4 },
      mockTx
    );

    mockFindByCode.mockResolvedValueOnce(makeOrgLevel());
    const conflictRes = await agent
      .post('/api/v1/org-levels')
      .send({ code: 'IC4', name: 'Duplicate', rankOrder: 4 });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.code).toBe('ORG_LEVEL_CONFLICT');
  });

  it('PATCH /api/v1/org-levels/:id updates record and rejects empty body or duplicate code', async () => {
    const agent = await createAuthenticatedAgent();

    const emptyRes = await agent.patch(`/api/v1/org-levels/${VALID_UUID}`).send({});
    expect(emptyRes.status).toBe(400);

    const existing = makeOrgLevel();
    mockFindById.mockResolvedValue(existing);
    mockFindByCode.mockResolvedValue(null);
    mockUpdate.mockResolvedValue(makeOrgLevel({ code: 'IC5', rankOrder: 5 }));

    const updateRes = await agent
      .patch(`/api/v1/org-levels/${VALID_UUID}`)
      .send({ code: 'ic5', rankOrder: 5 });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.orgLevel.code).toBe('IC5');
    expect(mockUpdate).toHaveBeenCalledWith(existing, { code: 'IC5', rankOrder: 5 }, mockTx);

    mockFindById.mockResolvedValueOnce(existing);
    mockFindByCode.mockResolvedValueOnce(
      makeOrgLevel({ id: '660e8400-e29b-41d4-a716-446655440001', code: 'IC6' })
    );
    const conflictRes = await agent
      .patch(`/api/v1/org-levels/${VALID_UUID}`)
      .send({ code: 'IC6' });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.code).toBe('ORG_LEVEL_CONFLICT');
  });

  it('DELETE /api/v1/org-levels/:id blocks in-use deletion with 409 and deletes when unreferenced', async () => {
    const agent = await createAuthenticatedAgent();
    const existing = makeOrgLevel();
    mockFindById.mockResolvedValue(existing);

    mockCountPayBandReferences.mockResolvedValueOnce(1);
    mockCountEmployeeReferences.mockResolvedValueOnce(0);

    const blockedByPayBandRes = await agent.delete(`/api/v1/org-levels/${VALID_UUID}`);
    expect(blockedByPayBandRes.status).toBe(409);
    expect(blockedByPayBandRes.body.code).toBe('ORG_LEVEL_IN_USE');
    expect(blockedByPayBandRes.body.message).toContain('1 pay band');

    mockCountPayBandReferences.mockResolvedValueOnce(0);
    mockCountEmployeeReferences.mockResolvedValueOnce(2);

    const blockedByEmployeeRes = await agent.delete(`/api/v1/org-levels/${VALID_UUID}`);
    expect(blockedByEmployeeRes.status).toBe(409);
    expect(blockedByEmployeeRes.body.code).toBe('ORG_LEVEL_IN_USE');
    expect(blockedByEmployeeRes.body.message).toContain('2 employees');

    mockCountPayBandReferences.mockResolvedValueOnce(0);
    mockCountEmployeeReferences.mockResolvedValueOnce(0);
    mockDelete.mockResolvedValueOnce(undefined);

    const deleteRes = await agent.delete(`/api/v1/org-levels/${VALID_UUID}`);
    expect(deleteRes.status).toBe(200);
    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
