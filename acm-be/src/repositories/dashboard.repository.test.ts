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
      bottomCount: 10,
      middleCount: 23,
      topCount: 10,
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
    expect(sql).toContain(`WHEN "localMax" = "localMin" THEN 'MIDDLE'`);
    expect(sql).toContain(`WHEN "basePay" < "localMin" + (("localMax" - "localMin") / 3.0) THEN 'BOTTOM'`);
    expect(sql).toContain(`WHEN "basePay" <= "localMin" + (2.0 * ("localMax" - "localMin") / 3.0) THEN 'MIDDLE'`);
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
      bottomCount: 0,
      middleCount: 0,
      topCount: 0,
    });
  });

  it('queries 30-day salary revisions using LAG and excludes initial hire rows', async () => {
    const expectedRow = {
      changeCount: 14,
      netCostDeltaUsd: '184200.50',
    };
    mockQuery.mockResolvedValue([expectedRow]);

    const result = await dashboardRepository.getRecentSalaryChanges({
      country: 'United States',
      department: 'ENG',
    });

    expect(result).toEqual(expectedRow);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain(`LAG(`);
    expect(sql).toContain(`PARTITION BY s."employeeId"`);
    expect(sql).toContain(`ORDER BY s."effectiveFrom" ASC, s."createdAt" ASC, s."id" ASC`);
    expect(sql).toContain(`"createdAt" >= NOW() - INTERVAL '30 days'`);
    expect(sql).toContain(`"prevTotalPayUsd" IS NOT NULL`);
    expect(sql).toContain(`"totalPayUsd" IS NOT NULL`);
    expect(sql).toContain(`s."deletedAt" IS NULL`);
    expect(options).toEqual({
      replacements: { country: 'United States', department: 'ENG' },
      type: QueryTypes.SELECT,
    });
  });

  it('returns zeroed fallback when recent salary changes query returns no rows', async () => {
    mockQuery.mockResolvedValue([]);

    const result = await dashboardRepository.getRecentSalaryChanges({});

    expect(result).toEqual({
      changeCount: 0,
      netCostDeltaUsd: 0,
    });
  });
});
