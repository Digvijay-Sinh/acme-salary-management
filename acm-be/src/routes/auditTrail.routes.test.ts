import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';
import { RawAuditRow } from '../types/auditTrail.types';

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockFindEvents = vi.fn();
const mockFindTimeline = vi.fn();
const mockFindDistinctActors = vi.fn();
const mockLoadReferenceLookups = vi.fn();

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

vi.mock('../repositories/auditTrail.repository', () => ({
  auditTrailRepository: {
    findEvents: (...args: unknown[]) => mockFindEvents(...args),
    findTimeline: (...args: unknown[]) => mockFindTimeline(...args),
    findDistinctActors: (...args: unknown[]) => mockFindDistinctActors(...args),
    loadReferenceLookups: (...args: unknown[]) => mockLoadReferenceLookups(...args),
  },
}));

import { createApp } from '../app';

const HR_ID_1 = '550e8400-e29b-41d4-a716-446655440001';
const EMP_ID_1 = '550e8400-e29b-41d4-a716-446655440010';
const PB_ID_1 = '550e8400-e29b-41d4-a716-446655440020';

function makeHrEmployee(): HrEmployee {
  return {
    id: HR_ID_1,
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash: hashPasswordSync('AcmeHr2026!'),
    isActive: true,
    lastLoginAt: null,
  } as HrEmployee;
}

const SAMPLE_ROWS: RawAuditRow[] = [
  {
    auditId: 'aud-1',
    entityId: EMP_ID_1,
    recordType: 'Employee',
    sourceTable: 'employeeSalaryDetailsAudit',
    rawAction: 'UPDATE',
    action: 'SALARY_CHANGE',
    oldValues: { employeeId: EMP_ID_1, basePay: '36400.00' },
    newValues: { employeeId: EMP_ID_1, basePay: '41200.00' },
    changedBy: HR_ID_1,
    changedAt: '2026-12-03T14:20:00.000Z',
    actorName: 'Maya Lin',
    actorEmail: 'maya.lin@acme.com',
  },
  {
    auditId: 'aud-2',
    entityId: PB_ID_1,
    recordType: 'OrgLevelPayBand',
    sourceTable: 'orgLevelPayBandsAudit',
    rawAction: 'UPDATE',
    action: 'UPDATE',
    oldValues: { jobGroupId: 'jg-1', orgLevelId: 'org-1', midBasePayUsd: '38000.00' },
    newValues: { jobGroupId: 'jg-1', orgLevelId: 'org-1', midBasePayUsd: '41500.00' },
    changedBy: HR_ID_1,
    changedAt: '2026-12-02T17:40:00.000Z',
    actorName: 'Maya Lin',
    actorEmail: 'maya.lin@acme.com',
  },
  {
    auditId: 'aud-3',
    entityId: EMP_ID_1,
    recordType: 'Employee',
    sourceTable: 'employeesAudit',
    rawAction: 'DELETE',
    action: 'DELETE',
    oldValues: { fullName: 'Priya Nair', employeeCode: 'ACM-4821', status: 'ACTIVE' },
    newValues: null,
    changedBy: HR_ID_1,
    changedAt: '2026-12-01T10:00:00.000Z',
    actorName: 'Maya Lin',
    actorEmail: 'maya.lin@acme.com',
  },
];

describe('Audit Trail HTTP Routes', () => {
  const app = createApp();
  let authCookie: string[] = [];

  beforeEach(async () => {
    vi.clearAllMocks();
    const hr = makeHrEmployee();
    mockHrFindByEmail.mockResolvedValue(hr);
    mockHrFindActiveById.mockResolvedValue(hr);
    mockHrUpdateLastLogin.mockResolvedValue(undefined);
    mockLoadReferenceLookups.mockResolvedValue({
      employees: { [EMP_ID_1]: 'Priya Nair' },
      orgLevels: { 'org-1': 'P3 · Senior' },
      jobGroups: { 'jg-1': 'Tech' },
      departments: {},
      locations: {},
    });
    mockFindEvents.mockResolvedValue(SAMPLE_ROWS);
    mockFindDistinctActors.mockResolvedValue([
      { id: HR_ID_1, fullName: 'Maya Lin', email: 'maya.lin@acme.com' },
    ]);
    mockFindTimeline.mockResolvedValue([SAMPLE_ROWS[0], SAMPLE_ROWS[2]]);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });
    authCookie = loginRes.headers['set-cookie'] as unknown as string[];
  });

  it('requires authentication on all audit trail endpoints', async () => {
    const res1 = await request(app).get('/api/v1/audit-trail');
    const res2 = await request(app).get('/api/v1/audit-trail/filters');
    const res3 = await request(app).get(`/api/v1/audit-trail/timeline/Employee/${EMP_ID_1}`);

    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
    expect(res3.status).toBe(401);
  });

  it('lists audit events with summary KPIs, pagination, and resolved entity names', async () => {
    const res = await request(app)
      .get('/api/v1/audit-trail?page=1&pageSize=2')
      .set('Cookie', authCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.items[0].entityName).toBe('Priya Nair');
    expect(res.body.data.items[0].actionLabel).toBe('Salary change');
    expect(res.body.data.items[1].entityName).toBe('Tech · P3 · Senior');
    expect(res.body.data.pagination).toEqual({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });
    expect(res.body.data.summary).toEqual({
      totalEvents: 3,
      employeeEvents: 2,
      frameworkEvents: 1,
      softDeletes: 1,
    });
  });

  it('filters by search term across entity names, fields, and values', async () => {
    const res = await request(app)
      .get('/api/v1/audit-trail?search=41200')
      .set('Cookie', authCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].auditId).toBe('aud-1');
  });

  it('forwards structured filters to repository and validates invalid query params', async () => {
    const validRes = await request(app)
      .get(`/api/v1/audit-trail?recordType=Employee&action=SALARY_CHANGE&changedBy=${HR_ID_1}&days=30`)
      .set('Cookie', authCookie);

    expect(validRes.status).toBe(200);
    expect(mockFindEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        recordType: 'Employee',
        action: 'SALARY_CHANGE',
        changedBy: HR_ID_1,
        fromDate: expect.any(Date),
      })
    );

    const invalidRes = await request(app)
      .get('/api/v1/audit-trail?recordType=HrEmployee')
      .set('Cookie', authCookie);
    expect(invalidRes.status).toBe(400);
  });

  it('returns filter metadata (actors and unique entities)', async () => {
    const res = await request(app)
      .get('/api/v1/audit-trail/filters')
      .set('Cookie', authCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.actors).toHaveLength(1);
    expect(res.body.data.entities).toEqual([
      { entityId: EMP_ID_1, recordType: 'Employee', entityName: 'Priya Nair' },
      { entityId: PB_ID_1, recordType: 'OrgLevelPayBand', entityName: 'Tech · P3 · Senior' },
    ]);
  });

  it('returns unified chronological timeline for an entity', async () => {
    const res = await request(app)
      .get(`/api/v1/audit-trail/timeline/Employee/${EMP_ID_1}?sortOrder=desc`)
      .set('Cookie', authCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.entity).toEqual({
      entityId: EMP_ID_1,
      recordType: 'Employee',
      entityName: 'Priya Nair',
    });
    expect(res.body.data.events).toHaveLength(2);
    expect(mockFindTimeline).toHaveBeenCalledWith('Employee', EMP_ID_1, 'desc');
  });

  it('enforces strict read-only access (POST/PUT/PATCH/DELETE return 404)', async () => {
    const [postRes, putRes, patchRes, delRes] = await Promise.all([
      request(app).post('/api/v1/audit-trail').set('Cookie', authCookie).send({}),
      request(app).put('/api/v1/audit-trail/aud-1').set('Cookie', authCookie).send({}),
      request(app).patch('/api/v1/audit-trail/aud-1').set('Cookie', authCookie).send({}),
      request(app).delete('/api/v1/audit-trail/aud-1').set('Cookie', authCookie),
    ]);

    expect(postRes.status).toBe(404);
    expect(putRes.status).toBe(404);
    expect(patchRes.status).toBe(404);
    expect(delRes.status).toBe(404);
  });
});
