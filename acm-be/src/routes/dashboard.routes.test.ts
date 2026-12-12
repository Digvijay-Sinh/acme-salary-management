import { hashPasswordSync } from '../utils/password';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HrEmployee } from '../models/HrEmployee';

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();
const mockGetKpis = vi.fn();
const mockGetLatestChanges = vi.fn();
const mockLoadReferenceLookups = vi.fn();
const mockGetRecentSalaryChanges = vi.fn();
const mockGetPayByCountry = vi.fn();
const mockGetPayByDepartment = vi.fn();
const mockGetPayByOrgLevel = vi.fn();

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
    getAggregatedMetrics: async (filters: unknown) => {
      const [kpis, byCountry, byDepartment, byOrgLevel] = await Promise.all([
        mockGetKpis(filters),
        mockGetPayByCountry(filters),
        mockGetPayByDepartment(filters),
        mockGetPayByOrgLevel(filters),
      ]);
      return { kpis, byCountry, byDepartment, byOrgLevel };
    },
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
    getLatestChanges: (...args: unknown[]) => mockGetLatestChanges(...args),
    getRecentSalaryChanges: (...args: unknown[]) =>
      mockGetRecentSalaryChanges(...args),
    getPayByCountry: (...args: unknown[]) => mockGetPayByCountry(...args),
    getPayByDepartment: (...args: unknown[]) => mockGetPayByDepartment(...args),
    getPayByOrgLevel: (...args: unknown[]) => mockGetPayByOrgLevel(...args),
  },
}));

vi.mock('../repositories/auditTrail.repository', () => ({
  auditTrailRepository: {
    loadReferenceLookups: (...args: unknown[]) => mockLoadReferenceLookups(...args),
  },
}));

import { createApp } from '../app';

const HR_ID_1 = '550e8400-e29b-41d4-a716-446655440001';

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
    mockGetLatestChanges.mockResolvedValue([]);
    mockLoadReferenceLookups.mockResolvedValue({
      employees: {},
      orgLevels: {},
      jobGroups: {},
      departments: {},
      locations: {},
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 0,
      netCostDeltaUsd: 0,
    });
    mockGetPayByCountry.mockResolvedValue([]);
    mockGetPayByDepartment.mockResolvedValue([]);
    mockGetPayByOrgLevel.mockResolvedValue([]);
  });

  it('returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/v1/dashboard');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(mockGetKpis).not.toHaveBeenCalled();
    expect(mockGetLatestChanges).not.toHaveBeenCalled();
  });

  it('returns dashboard KPIs, latestChanges, payMix, salarySpread, and breakdowns when authenticated without filters', async () => {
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
      basePayUsd: '690850000.00',
      bonusUsd: '92675000.00',
      allowancesUsd: '58975000.00',
      totalPayUsd: '842500000.00',
      spreadUnder40k: 820,
      spread40kTo65k: 2450,
      spread65kTo90k: 3120,
      spread90kTo120k: 2140,
      spread120kTo160k: 1040,
      spread160kPlus: 380,
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 142,
      netCostDeltaUsd: '1842000.00',
    });
    mockGetPayByCountry.mockResolvedValue([
      {
        locationId: 'loc-us',
        country: 'United States',
        headcount: 4000,
        averagePayUsd: '132000.50',
        totalPayUsd: '528002000.00',
      },
    ]);
    mockGetPayByDepartment.mockResolvedValue([
      {
        departmentId: 'dept-eng',
        departmentCode: 'ENG',
        departmentName: 'Engineering',
        headcount: 5000,
        averagePayUsd: '118500.00',
        totalPayUsd: '592500000.00',
      },
    ]);
    mockGetPayByOrgLevel.mockResolvedValue([
      {
        orgLevelId: 'lvl-p1',
        orgLevelCode: 'P1',
        orgLevelName: 'Associate',
        rankOrder: 1,
        headcount: 1200,
        averagePayUsd: '62000.00',
        totalPayUsd: '74400000.00',
      },
    ]);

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
      latestChanges: [],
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
      payMix: {
        basePayUsd: 690850000,
        bonusUsd: 92675000,
        allowancesUsd: 58975000,
        totalPayUsd: 842500000,
      },
      salarySpread: [
        { key: 'under_40k', label: '<$40k', minUsd: 0, maxUsd: 39999.99, count: 820 },
        { key: '40k_65k', label: '$40–65k', minUsd: 40000, maxUsd: 64999.99, count: 2450 },
        { key: '65k_90k', label: '$65–90k', minUsd: 65000, maxUsd: 89999.99, count: 3120 },
        { key: '90k_120k', label: '$90–120k', minUsd: 90000, maxUsd: 119999.99, count: 2140 },
        { key: '120k_160k', label: '$120–160k', minUsd: 120000, maxUsd: 159999.99, count: 1040 },
        { key: '160k_plus', label: '$160k+', minUsd: 160000, maxUsd: null, count: 380 },
      ],
      byCountry: [
        {
          locationId: 'loc-us',
          country: 'United States',
          headcount: 4000,
          averagePayUsd: 132000.5,
          totalPayUsd: 528002000,
        },
      ],
      byDepartment: [
        {
          departmentId: 'dept-eng',
          departmentCode: 'ENG',
          departmentName: 'Engineering',
          headcount: 5000,
          averagePayUsd: 118500,
          totalPayUsd: 592500000,
        },
      ],
      byOrgLevel: [
        {
          orgLevelId: 'lvl-p1',
          orgLevelCode: 'P1',
          orgLevelName: 'Associate',
          rankOrder: 1,
          headcount: 1200,
          averagePayUsd: 62000,
          totalPayUsd: 74400000,
        },
      ],
    });
    expect(mockGetKpis).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetLatestChanges).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetPayByCountry).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetPayByDepartment).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetPayByOrgLevel).toHaveBeenCalledWith({
      country: undefined,
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockLoadReferenceLookups).not.toHaveBeenCalled();
  });

  it('forwards optional country, department, and orgLevel filters to KPIs and latestChanges', async () => {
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
    expect(mockGetLatestChanges).toHaveBeenCalledWith({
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

  it('formats up to 5 latestChanges using auditTrail lookup and summary semantics', async () => {
    const cookies = await loginAndGetCookie(app);
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 10,
      salariedHeadcount: 10,
      totalYearlyPayCostUsd: '1000000.00',
      averageTotalPayUsd: '100000.00',
      medianTotalPayUsd: '100000.00',
      belowBandCount: 1,
      aboveBandCount: 1,
      withinBandCount: 8,
    });

    mockLoadReferenceLookups.mockResolvedValue({
      employees: {
        'emp-1': 'Priya Nair',
        'emp-2': 'Elena Rostova',
      },
      orgLevels: {
        'lvl-2': 'P2 · Mid',
        'lvl-3': 'P3 · Senior',
      },
      jobGroups: {},
      departments: {},
      locations: {},
    });

    mockGetLatestChanges.mockResolvedValue([
      {
        auditId: 'aud-1',
        entityId: 'emp-1',
        recordType: 'Employee',
        sourceTable: 'employeeSalaryDetailsAudit',
        rawAction: 'UPDATE',
        action: 'SALARY_CHANGE',
        oldValues: { employeeId: 'emp-1', basePay: 36400, currencyCode: 'USD' },
        newValues: { employeeId: 'emp-1', basePay: 41200, currencyCode: 'USD' },
        changedBy: HR_ID_1,
        changedAt: new Date('2026-12-09T14:20:00.000Z'),
        actorName: 'Maya Lin',
        actorEmail: 'maya.lin@acme.com',
      },
      {
        auditId: 'aud-2',
        entityId: 'emp-2',
        recordType: 'Employee',
        sourceTable: 'employeeSalaryDetailsAudit',
        rawAction: 'UPDATE',
        action: 'SALARY_CHANGE',
        oldValues: { employeeId: 'emp-2', bonus: 6500, currencyCode: 'USD' },
        newValues: { employeeId: 'emp-2', bonus: 9800, currencyCode: 'USD' },
        changedBy: HR_ID_1,
        changedAt: new Date('2026-12-08T10:00:00.000Z'),
        actorName: 'Maya Lin',
        actorEmail: 'maya.lin@acme.com',
      },
      {
        auditId: 'aud-3',
        entityId: 'emp-3',
        recordType: 'Employee',
        sourceTable: 'employeesAudit',
        rawAction: 'UPDATE',
        action: 'UPDATE',
        oldValues: { fullName: 'Kenji Sato', orgLevelId: 'lvl-2' },
        newValues: { fullName: 'Kenji Sato', orgLevelId: 'lvl-3' },
        changedBy: null,
        changedAt: new Date('2026-12-01T09:00:00.000Z'),
        actorName: null,
        actorEmail: null,
      },
      {
        auditId: 'aud-4',
        entityId: 'emp-4',
        recordType: 'Employee',
        sourceTable: 'employeesAudit',
        rawAction: 'CREATE',
        action: 'CREATE',
        oldValues: null,
        newValues: { fullName: 'Oliver Grant' },
        changedBy: HR_ID_1,
        changedAt: new Date('2026-11-30T08:00:00.000Z'),
        actorName: 'Maya Lin',
        actorEmail: 'maya.lin@acme.com',
      },
      {
        auditId: 'aud-5',
        entityId: 'emp-5',
        recordType: 'Employee',
        sourceTable: 'employeeSalaryDetailsAudit',
        rawAction: 'CREATE',
        action: 'SALARY_CHANGE',
        oldValues: null,
        newValues: { employeeId: 'emp-5', basePay: 95200, currencyCode: 'USD' },
        changedBy: HR_ID_1,
        changedAt: new Date('2026-11-29T08:00:00.000Z'),
        actorName: 'Maya Lin',
        actorEmail: 'maya.lin@acme.com',
      },
      {
        auditId: 'aud-6',
        entityId: 'emp-6',
        recordType: 'Employee',
        sourceTable: 'employeesAudit',
        rawAction: 'CREATE',
        action: 'CREATE',
        oldValues: null,
        newValues: { fullName: 'Should Be Truncated' },
        changedBy: HR_ID_1,
        changedAt: new Date('2026-11-28T08:00:00.000Z'),
        actorName: 'Maya Lin',
        actorEmail: 'maya.lin@acme.com',
      },
    ]);

    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body.data.latestChanges).toHaveLength(5);
    expect(res.body.data.latestChanges[0]).toEqual({
      auditId: 'aud-1',
      entityId: 'emp-1',
      entityName: 'Priya Nair',
      action: 'SALARY_CHANGE',
      summary: 'Base salary: $36,400 → $41,200',
      changedAt: '2026-12-09T14:20:00.000Z',
      changedByName: 'Maya Lin',
    });
    expect(res.body.data.latestChanges[1].summary).toBe(
      'Annual bonus: $6,500 → $9,800'
    );
    expect(res.body.data.latestChanges[2]).toMatchObject({
      entityName: 'Kenji Sato',
      summary: 'Org level: P2 · Mid → P3 · Senior',
      changedByName: 'System',
    });
    expect(res.body.data.latestChanges[3]).toMatchObject({
      entityName: 'Oliver Grant',
      summary: 'Created',
    });
    expect(res.body.data.latestChanges[4]).toMatchObject({
      entityName: 'emp-5',
      summary: 'Base salary: $95,200',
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
