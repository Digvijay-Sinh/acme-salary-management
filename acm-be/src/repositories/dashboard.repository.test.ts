import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryTypes } from 'sequelize';

const mockQuery = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    query: (...args: unknown[]) => mockQuery(...args),
  },
}));

import { dashboardRepository } from './dashboard.repository';

describe('dashboardRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('queries active employees CTE with parameterized filters', async () => {
    const expectedRow = {
      totalHeadcount: 50,
      salariedHeadcount: 48,
      totalYearlyPayCostUsd: '4000000.00',
      averageTotalPayUsd: '83333.33',
      medianTotalPayUsd: '80000.00',
      belowBandCount: 3,
      aboveBandCount: 2,
      withinBandCount: 43,
    };
    mockQuery.mockResolvedValue([expectedRow]);

    const result = await dashboardRepository.getKpis({
      country: 'India',
      department: 'ENG',
      orgLevel: 'P3',
    });

    expect(result).toEqual(expectedRow);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain(`e."status" = 'ACTIVE'`);
    expect(sql).toContain(`e."deletedAt" IS NULL`);
    expect(sql).toContain(`LOWER(l."country") = LOWER(:country)`);
    expect(sql).toContain(`LOWER(d."code") = LOWER(:department)`);
    expect(sql).toContain(`LOWER(ol."code") = LOWER(:orgLevel)`);
    expect(sql).toContain('PERCENTILE_CONT(0.5)');
    expect(options).toEqual({
      replacements: { country: 'India', department: 'ENG', orgLevel: 'P3' },
      type: QueryTypes.SELECT,
    });
  });

  it('returns zeroed fallback when query returns no rows', async () => {
    mockQuery.mockResolvedValue([]);

    const result = await dashboardRepository.getKpis({});

    expect(result).toEqual({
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
