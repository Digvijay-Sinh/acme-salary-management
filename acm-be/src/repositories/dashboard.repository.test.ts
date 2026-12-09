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

  it('queries pay by country grouped by locationId and country sorted by averagePayUsd DESC', async () => {
    const expectedRows = [
      {
        locationId: 'loc-1',
        country: 'United States',
        headcount: 100,
        averagePayUsd: '140000.00',
        totalPayUsd: '14000000.00',
      },
      {
        locationId: 'loc-2',
        country: 'India',
        headcount: 200,
        averagePayUsd: '45000.00',
        totalPayUsd: '9000000.00',
      },
    ];
    mockQuery.mockResolvedValue(expectedRows);

    const result = await dashboardRepository.getPayByCountry({ department: 'ENG' });

    expect(result).toEqual(expectedRows);
    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain('WHERE "hasSalary" = true AND "locationId" IS NOT NULL');
    expect(sql).toContain('GROUP BY "locationId", "country"');
    expect(sql).toContain('ORDER BY "averagePayUsd" DESC, "country" ASC');
    expect(options).toEqual({
      replacements: { department: 'ENG' },
      type: QueryTypes.SELECT,
    });
  });

  it('queries pay by department grouped and sorted by averagePayUsd DESC', async () => {
    const expectedRows = [
      {
        departmentId: 'dept-1',
        departmentCode: 'ENG',
        departmentName: 'Engineering',
        headcount: 150,
        averagePayUsd: '125000.00',
        totalPayUsd: '18750000.00',
      },
    ];
    mockQuery.mockResolvedValue(expectedRows);

    const result = await dashboardRepository.getPayByDepartment({ country: 'India' });

    expect(result).toEqual(expectedRows);
    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain('WHERE "hasSalary" = true AND "departmentId" IS NOT NULL');
    expect(sql).toContain('GROUP BY "departmentId", "departmentCode", "departmentName"');
    expect(sql).toContain('ORDER BY "averagePayUsd" DESC, "departmentName" ASC');
    expect(options).toEqual({
      replacements: { country: 'India' },
      type: QueryTypes.SELECT,
    });
  });

  it('queries pay by org level grouped and sorted by rankOrder ASC', async () => {
    const expectedRows = [
      {
        orgLevelId: 'lvl-1',
        orgLevelCode: 'P1',
        orgLevelName: 'Associate',
        rankOrder: 1,
        headcount: 80,
        averagePayUsd: '60000.00',
        totalPayUsd: '4800000.00',
      },
      {
        orgLevelId: 'lvl-2',
        orgLevelCode: 'P3',
        orgLevelName: 'Senior',
        rankOrder: 3,
        headcount: 40,
        averagePayUsd: '110000.00',
        totalPayUsd: '4400000.00',
      },
    ];
    mockQuery.mockResolvedValue(expectedRows);

    const result = await dashboardRepository.getPayByOrgLevel({});

    expect(result).toEqual(expectedRows);
    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain('WHERE "hasSalary" = true AND "orgLevelId" IS NOT NULL');
    expect(sql).toContain('GROUP BY "orgLevelId", "orgLevelCode", "orgLevelName", "rankOrder"');
    expect(sql).toContain('ORDER BY "rankOrder" ASC, "orgLevelCode" ASC');
    expect(options).toEqual({
      replacements: {},
      type: QueryTypes.SELECT,
    });
  });
});
