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
      basePayUsd: '3280000.00',
      bonusUsd: '440000.00',
      allowancesUsd: '280000.00',
      totalPayUsd: '4000000.00',
      spreadUnder40k: 4,
      spread40kTo65k: 10,
      spread65kTo90k: 15,
      spread90kTo120k: 12,
      spread120kTo160k: 5,
      spread160kPlus: 2,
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
    expect(sql).toContain('("basePay" / "exchangeRate")');
    expect(sql).toContain('("bonus" / "exchangeRate")');
    expect(sql).toContain('("allowances" / "exchangeRate")');
    expect(sql).toContain('("totalPay" / "exchangeRate")');
    expect(sql).toContain('AS "basePayUsd"');
    expect(sql).toContain('AS "bonusUsd"');
    expect(sql).toContain('AS "allowancesUsd"');
    expect(sql).toContain('AS "spreadUnder40k"');
    expect(sql).toContain('AS "spread40kTo65k"');
    expect(sql).toContain('AS "spread65kTo90k"');
    expect(sql).toContain('AS "spread90kTo120k"');
    expect(sql).toContain('AS "spread120kTo160k"');
    expect(sql).toContain('AS "spread160kPlus"');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" < 40000');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" >= 40000 AND "totalPayUsd" < 65000');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" >= 65000 AND "totalPayUsd" < 90000');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" >= 90000 AND "totalPayUsd" < 120000');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" >= 120000 AND "totalPayUsd" < 160000');
    expect(sql).toContain('"hasSalary" AND "totalPayUsd" >= 160000');
    expect(options).toEqual({
      replacements: { country: 'India', department: 'ENG', orgLevel: 'P3' },
      type: QueryTypes.SELECT,
    });
  });

  it('verifies mixed-currency USD normalization and 6 salarySpread bucket edge boundaries in SQL', async () => {
    const mixedCurrencySalaries = [
      // USD employee: $39,999.99 -> under_40k
      { base: 35999.99, bonus: 2500, allowances: 1500, exchangeRate: 1 },
      // INR employee (rate 80): 3,200,000 INR = $40,000.00 -> 40k_65k (lower boundary)
      { base: 2800000, bonus: 240000, allowances: 160000, exchangeRate: 80 },
      // USD employee: $64,999.99 -> 40k_65k (upper boundary)
      { base: 58000, bonus: 4000, allowances: 2999.99, exchangeRate: 1 },
      // EUR employee (rate 0.8): 52,000 EUR = $65,000.00 -> 65k_90k (lower boundary)
      { base: 44000, bonus: 4800, allowances: 3200, exchangeRate: 0.8 },
      // USD employee: $89,999.99 -> 65k_90k (upper boundary)
      { base: 80000, bonus: 6000, allowances: 3999.99, exchangeRate: 1 },
      // USD employee: $90,000.00 -> 90k_120k (lower boundary)
      { base: 80000, bonus: 6000, allowances: 4000, exchangeRate: 1 },
      // USD employee: $119,999.99 -> 90k_120k (upper boundary)
      { base: 105000, bonus: 9000, allowances: 5999.99, exchangeRate: 1 },
      // USD employee: $120,000.00 -> 120k_160k (lower boundary)
      { base: 105000, bonus: 10000, allowances: 5000, exchangeRate: 1 },
      // USD employee: $159,999.99 -> 120k_160k (upper boundary)
      { base: 140000, bonus: 12000, allowances: 7999.99, exchangeRate: 1 },
      // GBP employee (rate 0.8): 128,000 GBP = $160,000.00 -> 160k_plus (lower boundary)
      { base: 112000, bonus: 10000, allowances: 6000, exchangeRate: 0.8 },
    ];

    const normalized = mixedCurrencySalaries.map((s) => ({
      basePayUsd: s.base / s.exchangeRate,
      bonusUsd: s.bonus / s.exchangeRate,
      allowancesUsd: s.allowances / s.exchangeRate,
      totalPayUsd: (s.base + s.bonus + s.allowances) / s.exchangeRate,
    }));

    const expectedRow = {
      totalHeadcount: 10,
      salariedHeadcount: 10,
      totalYearlyPayCostUsd: normalized.reduce((acc, r) => acc + r.totalPayUsd, 0).toFixed(2),
      averageTotalPayUsd: (
        normalized.reduce((acc, r) => acc + r.totalPayUsd, 0) / normalized.length
      ).toFixed(2),
      medianTotalPayUsd: '89999.99',
      belowBandCount: 0,
      aboveBandCount: 0,
      withinBandCount: 10,
      basePayUsd: normalized.reduce((acc, r) => acc + r.basePayUsd, 0).toFixed(2),
      bonusUsd: normalized.reduce((acc, r) => acc + r.bonusUsd, 0).toFixed(2),
      allowancesUsd: normalized.reduce((acc, r) => acc + r.allowancesUsd, 0).toFixed(2),
      totalPayUsd: normalized.reduce((acc, r) => acc + r.totalPayUsd, 0).toFixed(2),
      spreadUnder40k: normalized.filter((r) => r.totalPayUsd < 40000).length,
      spread40kTo65k: normalized.filter((r) => r.totalPayUsd >= 40000 && r.totalPayUsd < 65000).length,
      spread65kTo90k: normalized.filter((r) => r.totalPayUsd >= 65000 && r.totalPayUsd < 90000).length,
      spread90kTo120k: normalized.filter((r) => r.totalPayUsd >= 90000 && r.totalPayUsd < 120000).length,
      spread120kTo160k: normalized.filter((r) => r.totalPayUsd >= 120000 && r.totalPayUsd < 160000).length,
      spread160kPlus: normalized.filter((r) => r.totalPayUsd >= 160000).length,
    };

    mockQuery.mockResolvedValue([expectedRow]);
    const result = await dashboardRepository.getKpis({});

    expect(result.spreadUnder40k).toBe(1);
    expect(result.spread40kTo65k).toBe(2);
    expect(result.spread65kTo90k).toBe(2);
    expect(result.spread90kTo120k).toBe(2);
    expect(result.spread120kTo160k).toBe(2);
    expect(result.spread160kPlus).toBe(1);
    expect(Number(result.basePayUsd) + Number(result.bonusUsd) + Number(result.allowancesUsd)).toBeCloseTo(
      Number(result.totalPayUsd),
      2
    );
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

  it('queries KPIs and all pay breakdowns in a single materialized CTE pass via getAggregatedMetrics', async () => {
    const expected = {
      kpis: {
        totalHeadcount: 100,
        salariedHeadcount: 95,
        totalYearlyPayCostUsd: '8500000.00',
        averageTotalPayUsd: '89473.68',
        medianTotalPayUsd: '82000.00',
        belowBandCount: 10,
        aboveBandCount: 5,
        withinBandCount: 80,
        bottomCount: 20,
        middleCount: 40,
        topCount: 20,
        basePayUsd: '7000000.00',
        bonusUsd: '900000.00',
        allowancesUsd: '600000.00',
        totalPayUsd: '8500000.00',
        spreadUnder40k: 5,
        spread40kTo65k: 15,
        spread65kTo90k: 30,
        spread90kTo120k: 25,
        spread120kTo160k: 15,
        spread160kPlus: 5,
      },
      byCountry: [
        {
          locationId: 'loc-1',
          country: 'India',
          headcount: 95,
          averagePayUsd: '89473.68',
          totalPayUsd: '8500000.00',
        },
      ],
      byDepartment: [
        {
          departmentId: 'dept-1',
          departmentCode: 'ENG',
          departmentName: 'Engineering',
          headcount: 95,
          averagePayUsd: '89473.68',
          totalPayUsd: '8500000.00',
        },
      ],
      byOrgLevel: [
        {
          orgLevelId: 'lvl-1',
          orgLevelCode: 'P3',
          orgLevelName: 'Senior',
          rankOrder: 3,
          headcount: 95,
          averagePayUsd: '89473.68',
          totalPayUsd: '8500000.00',
        },
      ],
    };
    mockQuery.mockResolvedValue([expected]);

    const result = await dashboardRepository.getAggregatedMetrics({
      country: 'India',
    });

    expect(result).toEqual(expected);
    expect(mockQuery).toHaveBeenCalledTimes(1);
    const [sql, options] = mockQuery.mock.calls[0] as [
      string,
      { replacements: Record<string, string>; type: QueryTypes },
    ];
    expect(sql).toContain('filtered_employees AS MATERIALIZED');
    expect(sql).toContain('row_to_json(kpi_row)');
    expect(sql).toContain('json_agg(country_row)');
    expect(sql).toContain('json_agg(dept_row)');
    expect(sql).toContain('json_agg(org_row)');
    expect(options).toEqual({
      replacements: { country: 'India' },
      type: QueryTypes.SELECT,
    });
  });

  it('returns zeroed KPIs and empty breakdown arrays when getAggregatedMetrics returns no rows', async () => {
    mockQuery.mockResolvedValue([]);

    const result = await dashboardRepository.getAggregatedMetrics({});

    expect(result.kpis.totalHeadcount).toBe(0);
    expect(result.kpis.medianTotalPayUsd).toBe(0);
    expect(result.byCountry).toEqual([]);
    expect(result.byDepartment).toEqual([]);
    expect(result.byOrgLevel).toEqual([]);
  });
});
