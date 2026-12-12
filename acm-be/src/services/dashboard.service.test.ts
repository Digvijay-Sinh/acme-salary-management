import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetKpis = vi.fn();
const mockGetLatestChanges = vi.fn();
const mockFormatRawAuditRows = vi.fn();
const mockGetRecentSalaryChanges = vi.fn();
const mockGetPayByCountry = vi.fn();
const mockGetPayByDepartment = vi.fn();
const mockGetPayByOrgLevel = vi.fn();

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

vi.mock('./auditTrail.service', async () => {
  const actual = await vi.importActual<typeof import('./auditTrail.service')>(
    './auditTrail.service'
  );
  return {
    ...actual,
    auditTrailService: {
      ...actual.auditTrailService,
      formatRawAuditRows: (...args: unknown[]) => mockFormatRawAuditRows(...args),
    },
  };
});

import { dashboardService } from './dashboard.service';

describe('dashboardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetLatestChanges.mockResolvedValue([]);
    mockFormatRawAuditRows.mockResolvedValue([]);
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: 0,
      netCostDeltaUsd: 0,
    });
    mockGetPayByCountry.mockResolvedValue([]);
    mockGetPayByDepartment.mockResolvedValue([]);
    mockGetPayByOrgLevel.mockResolvedValue([]);
  });

  it('normalizes blank filter strings to undefined and coerces numeric strings', async () => {
    mockGetKpis.mockResolvedValue({
      totalHeadcount: '120',
      salariedHeadcount: '115',
      totalYearlyPayCostUsd: '9850000.50',
      averageTotalPayUsd: '85652.18',
      medianTotalPayUsd: '79000.00',
      belowBandCount: '12',
      aboveBandCount: '8',
      withinBandCount: '95',
      bottomCount: '23',
      middleCount: '51',
      topCount: '21',
      basePayUsd: '8077000.40',
      bonusUsd: '1083500.05',
      allowancesUsd: '689500.05',
      totalPayUsd: '9850000.50',
      spreadUnder40k: '10',
      spread40kTo65k: '24',
      spread65kTo90k: '35',
      spread90kTo120k: '28',
      spread120kTo160k: '12',
      spread160kPlus: '6',
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: '14',
      netCostDeltaUsd: '184200.75',
    });
    mockGetPayByCountry.mockResolvedValue([
      {
        locationId: 'loc-in',
        country: 'India',
        headcount: '115',
        averagePayUsd: '85652.18',
        totalPayUsd: '9850000.50',
      },
    ]);
    mockGetPayByDepartment.mockResolvedValue([
      {
        departmentId: 'dept-eng',
        departmentCode: 'ENG',
        departmentName: 'Engineering',
        headcount: '115',
        averagePayUsd: '85652.18',
        totalPayUsd: '9850000.50',
      },
    ]);
    mockGetPayByOrgLevel.mockResolvedValue([
      {
        orgLevelId: 'lvl-p3',
        orgLevelCode: 'P3',
        orgLevelName: 'Senior',
        rankOrder: '3',
        headcount: '115',
        averagePayUsd: '85652.18',
        totalPayUsd: '9850000.50',
      },
    ]);

    const result = await dashboardService.getDashboard({
      country: '  India  ',
      department: '   ',
      orgLevel: '',
    });

    expect(mockGetKpis).toHaveBeenCalledWith({
      country: 'India',
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetLatestChanges).toHaveBeenCalledWith({
      country: 'India',
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetRecentSalaryChanges).toHaveBeenCalledWith({
      country: 'India',
      department: undefined,
      orgLevel: undefined,
    });
    expect(mockGetPayByCountry).toHaveBeenCalledWith({
      country: 'India',
      department: undefined,
      orgLevel: undefined,
    });

    expect(result).toEqual({
      kpis: {
        totalHeadcount: 120,
        salariedHeadcount: 115,
        totalYearlyPayCostUsd: 9850000.5,
        averageTotalPayUsd: 85652.18,
        medianTotalPayUsd: 79000,
        belowBandCount: 12,
        aboveBandCount: 8,
        withinBandCount: 95,
      },
      latestChanges: [],
      bandThirds: {
        bottomCount: 23,
        middleCount: 51,
        topCount: 21,
        totalWithinCount: 95,
      },
      recentSalaryChanges: {
        changeCount: 14,
        netCostDeltaUsd: 184200.75,
        windowDays: 30,
      },
      payMix: {
        basePayUsd: 8077000.4,
        bonusUsd: 1083500.05,
        allowancesUsd: 689500.05,
        totalPayUsd: 9850000.5,
      },
      salarySpread: [
        { key: 'under_40k', label: '<$40k', minUsd: 0, maxUsd: 39999.99, count: 10 },
        { key: '40k_65k', label: '$40–65k', minUsd: 40000, maxUsd: 64999.99, count: 24 },
        { key: '65k_90k', label: '$65–90k', minUsd: 65000, maxUsd: 89999.99, count: 35 },
        { key: '90k_120k', label: '$90–120k', minUsd: 90000, maxUsd: 119999.99, count: 28 },
        { key: '120k_160k', label: '$120–160k', minUsd: 120000, maxUsd: 159999.99, count: 12 },
        { key: '160k_plus', label: '$160k+', minUsd: 160000, maxUsd: null, count: 6 },
      ],
      byCountry: [
        {
          locationId: 'loc-in',
          country: 'India',
          headcount: 115,
          averagePayUsd: 85652.18,
          totalPayUsd: 9850000.5,
        },
      ],
      byDepartment: [
        {
          departmentId: 'dept-eng',
          departmentCode: 'ENG',
          departmentName: 'Engineering',
          headcount: 115,
          averagePayUsd: 85652.18,
          totalPayUsd: 9850000.5,
        },
      ],
      byOrgLevel: [
        {
          orgLevelId: 'lvl-p3',
          orgLevelCode: 'P3',
          orgLevelName: 'Senior',
          rankOrder: 3,
          headcount: 115,
          averagePayUsd: 85652.18,
          totalPayUsd: 9850000.5,
        },
      ],
    });
  });

  it('defaults missing or zero metrics safely and preserves negative deltas', async () => {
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
      basePayUsd: 0,
      bonusUsd: 0,
      allowancesUsd: 0,
      totalPayUsd: 0,
      spreadUnder40k: 0,
      spread40kTo65k: 0,
      spread65kTo90k: 0,
      spread90kTo120k: 0,
      spread120kTo160k: 0,
      spread160kPlus: 0,
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: '3',
      netCostDeltaUsd: '-120000.00',
    });

    const result = await dashboardService.getDashboard({});

    expect(result.kpis).toEqual({
      totalHeadcount: 0,
      salariedHeadcount: 0,
      totalYearlyPayCostUsd: 0,
      averageTotalPayUsd: 0,
      medianTotalPayUsd: 0,
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 0,
    });
    expect(result.latestChanges).toEqual([]);
    expect(result.bandThirds).toEqual({
      bottomCount: 0,
      middleCount: 0,
      topCount: 0,
      totalWithinCount: 0,
    });
    expect(result.recentSalaryChanges).toEqual({
      changeCount: 3,
      netCostDeltaUsd: -120000,
      windowDays: 30,
    });
    expect(result.payMix).toEqual({
      basePayUsd: 0,
      bonusUsd: 0,
      allowancesUsd: 0,
      totalPayUsd: 0,
    });
    expect(result.salarySpread).toHaveLength(6);
    expect(result.salarySpread.map((bucket) => [bucket.key, bucket.minUsd, bucket.maxUsd])).toEqual([
      ['under_40k', 0, 39999.99],
      ['40k_65k', 40000, 64999.99],
      ['65k_90k', 65000, 89999.99],
      ['90k_120k', 90000, 119999.99],
      ['120k_160k', 120000, 159999.99],
      ['160k_plus', 160000, null],
    ]);
    expect(result.salarySpread.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it('maps formatted audit items to DashboardLatestChangeItem and caps at 5 items', async () => {
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 6,
      salariedHeadcount: 6,
      totalYearlyPayCostUsd: 600000,
      averageTotalPayUsd: 100000,
      medianTotalPayUsd: 100000,
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 6,
      bottomCount: 0,
      middleCount: 0,
      topCount: 0,
      basePayUsd: 0,
      bonusUsd: 0,
      allowancesUsd: 0,
      totalPayUsd: 0,
      spreadUnder40k: 0,
      spread40kTo65k: 0,
      spread65kTo90k: 0,
      spread90kTo120k: 0,
      spread120kTo160k: 0,
      spread160kPlus: 0,
    });

    const formattedItems = Array.from({ length: 6 }, (_, index) => ({
      auditId: `aud-${index + 1}`,
      entityId: `emp-${index + 1}`,
      recordType: 'Employee',
      entityName: `Employee ${index + 1}`,
      action: 'SALARY_CHANGE',
      actionLabel: 'Salary change',
      changes: [
        {
          field: 'basePay',
          label: 'Base salary',
          oldValue: 50000,
          newValue: 55000 + index * 1000,
        },
      ],
      changedBy: 'hr-1',
      actorName: 'Maya Lin',
      actorEmail: 'maya.lin@acme.com',
      changedAt: `2026-12-0${index + 1}T10:00:00.000Z`,
      oldValues: { basePay: 50000, currencyCode: 'USD' },
      newValues: { basePay: 55000 + index * 1000, currencyCode: 'USD' },
    }));

    mockFormatRawAuditRows.mockResolvedValue(formattedItems);

    const result = await dashboardService.getDashboard({});

    expect(result.latestChanges).toHaveLength(5);
    expect(result.latestChanges[0]).toEqual({
      auditId: 'aud-1',
      entityId: 'emp-1',
      entityName: 'Employee 1',
      action: 'SALARY_CHANGE',
      summary: 'Base salary: $50,000 → $55,000',
      changedAt: '2026-12-01T10:00:00.000Z',
      changedByName: 'Maya Lin',
    });
  });

  it('preserves exact decimal precision for mixed-currency payMix totals', async () => {
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 3,
      salariedHeadcount: 3,
      totalYearlyPayCostUsd: '264999.95',
      averageTotalPayUsd: '88333.32',
      medianTotalPayUsd: '65000.00',
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 3,
      basePayUsd: '230999.99',
      bonusUsd: '20799.98',
      allowancesUsd: '13199.98',
      totalPayUsd: '264999.95',
      spreadUnder40k: 1,
      spread40kTo65k: 0,
      spread65kTo90k: 1,
      spread90kTo120k: 0,
      spread120kTo160k: 0,
      spread160kPlus: 1,
    });

    const result = await dashboardService.getDashboard({});

    expect(result.payMix).toEqual({
      basePayUsd: 230999.99,
      bonusUsd: 20799.98,
      allowancesUsd: 13199.98,
      totalPayUsd: 264999.95,
    });
    expect(result.salarySpread.map((b) => b.count)).toEqual([1, 0, 1, 0, 0, 1]);
  });
});
