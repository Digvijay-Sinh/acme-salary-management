import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetKpis = vi.fn();
const mockGetPayByCountry = vi.fn();
const mockGetPayByDepartment = vi.fn();
const mockGetPayByOrgLevel = vi.fn();

vi.mock('../repositories/dashboard.repository', () => ({
  dashboardRepository: {
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
    getPayByCountry: (...args: unknown[]) => mockGetPayByCountry(...args),
    getPayByDepartment: (...args: unknown[]) => mockGetPayByDepartment(...args),
    getPayByOrgLevel: (...args: unknown[]) => mockGetPayByOrgLevel(...args),
  },
}));

import { dashboardService } from './dashboard.service';

describe('dashboardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
  });
});
