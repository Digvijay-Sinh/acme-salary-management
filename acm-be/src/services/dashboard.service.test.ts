import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetKpis = vi.fn();
const mockGetLatestChanges = vi.fn();
const mockFormatRawAuditRows = vi.fn();

vi.mock('../repositories/dashboard.repository', () => ({
  dashboardRepository: {
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
    getLatestChanges: (...args: unknown[]) => mockGetLatestChanges(...args),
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
    });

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
    });
  });

  it('defaults missing or zero metrics safely', async () => {
    mockGetKpis.mockResolvedValue({
      totalHeadcount: 0,
      salariedHeadcount: 0,
      totalYearlyPayCostUsd: 0,
      averageTotalPayUsd: 0,
      medianTotalPayUsd: 0,
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 0,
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
});
