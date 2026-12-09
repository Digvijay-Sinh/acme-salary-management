import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetKpis = vi.fn();

vi.mock('../repositories/dashboard.repository', () => ({
  dashboardRepository: {
    getKpis: (...args: unknown[]) => mockGetKpis(...args),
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
