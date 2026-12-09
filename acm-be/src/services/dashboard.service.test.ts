import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetKpis = vi.fn();
const mockGetRecentSalaryChanges = vi.fn();

vi.mock('../repositories/dashboard.repository', () => ({
  dashboardRepository: {
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
    getRecentSalaryChanges: (...args: unknown[]) =>
      mockGetRecentSalaryChanges(...args),
  },
}));

import { dashboardService } from './dashboard.service';

describe('dashboardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    });
    mockGetRecentSalaryChanges.mockResolvedValue({
      changeCount: '14',
      netCostDeltaUsd: '184200.75',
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
    expect(mockGetRecentSalaryChanges).toHaveBeenCalledWith({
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
  });
});
