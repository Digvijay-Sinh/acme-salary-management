import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { DashboardQuery, RawDashboardKpiRow } from '../types/dashboard.types';

function buildFilterClauses(filters: DashboardQuery): {
  whereClause: string;
  replacements: Record<string, string>;
} {
  const clauses = [`e."status" = 'ACTIVE'`, `e."deletedAt" IS NULL`];
  const replacements: Record<string, string> = {};

  if (filters.country) {
    clauses.push(`(l."id"::text = :country OR LOWER(l."country") = LOWER(:country))`);
    replacements.country = filters.country;
  }

  if (filters.department) {
    clauses.push(
      `(d."id"::text = :department OR LOWER(d."code") = LOWER(:department) OR LOWER(d."name") = LOWER(:department))`
    );
    replacements.department = filters.department;
  }

  if (filters.orgLevel) {
    clauses.push(
      `(ol."id"::text = :orgLevel OR LOWER(ol."code") = LOWER(:orgLevel) OR LOWER(ol."name") = LOWER(:orgLevel))`
    );
    replacements.orgLevel = filters.orgLevel;
  }

  return {
    whereClause: clauses.join(' AND '),
    replacements,
  };
}

export const dashboardRepository = {
  async getKpis(filters: DashboardQuery): Promise<RawDashboardKpiRow> {
    const { whereClause, replacements } = buildFilterClauses(filters);

    const sql = `
      WITH base_employees AS (
        SELECT
          e."id",
          (s."id" IS NOT NULL AND rate."exchangeRate" > 0) AS "hasSalary",
          rate."exchangeRate",
          s."basePay"::numeric AS "basePay",
          COALESCE(s."bonus", 0)::numeric AS "bonus",
          COALESCE(s."allowances", 0)::numeric AS "allowances",
          COALESCE(s."totalPay", s."basePay" + COALESCE(s."bonus", 0) + COALESCE(s."allowances", 0))::numeric AS "totalPay",
          pb."id" AS "payBandId",
          ROUND((pb."minBasePayUsd"::numeric * l."payMultiplier"::numeric * rate."exchangeRate"), 2) AS "localMin",
          ROUND((pb."maxBasePayUsd"::numeric * l."payMultiplier"::numeric * rate."exchangeRate"), 2) AS "localMax"
        FROM "employees" e
        LEFT JOIN "locations" l ON l."id" = e."locationId" AND l."deletedAt" IS NULL
        LEFT JOIN "departments" d ON d."id" = e."departmentId" AND d."deletedAt" IS NULL
        LEFT JOIN "orgLevels" ol ON ol."id" = e."orgLevelId" AND ol."deletedAt" IS NULL
        LEFT JOIN "employeeSalaryDetails" s ON s."employeeId" = e."id" AND s."isCurrent" = true AND s."deletedAt" IS NULL
        LEFT JOIN "currencies" salCur ON salCur."code" = s."currencyCode" AND salCur."deletedAt" IS NULL
        LEFT JOIN "currencies" locCur ON locCur."code" = l."currencyCode" AND locCur."deletedAt" IS NULL
        LEFT JOIN "orgLevelPayBands" pb ON pb."orgLevelId" = e."orgLevelId" AND pb."jobGroupId" = e."jobGroupId" AND pb."deletedAt" IS NULL
        CROSS JOIN LATERAL (
          SELECT COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric AS "exchangeRate"
        ) rate
        WHERE ${whereClause}
      ),
      filtered_employees AS (
        SELECT
          "id",
          "hasSalary",
          CASE WHEN "hasSalary" THEN ("basePay" / "exchangeRate") ELSE NULL END AS "basePayUsd",
          CASE WHEN "hasSalary" THEN ("bonus" / "exchangeRate") ELSE NULL END AS "bonusUsd",
          CASE WHEN "hasSalary" THEN ("allowances" / "exchangeRate") ELSE NULL END AS "allowancesUsd",
          CASE WHEN "hasSalary" THEN ("totalPay" / "exchangeRate") ELSE NULL END AS "totalPayUsd",
          CASE
            WHEN "hasSalary" AND "payBandId" IS NOT NULL AND "localMin" IS NOT NULL AND "localMax" IS NOT NULL THEN
              CASE
                WHEN "basePay" < "localMin" THEN 'BELOW'
                WHEN "basePay" > "localMax" THEN 'ABOVE'
                ELSE 'WITHIN'
              END
            ELSE NULL
          END AS "bandStatus"
        FROM base_employees
      )
      SELECT
        COUNT(*)::int AS "totalHeadcount",
        COUNT(*) FILTER (WHERE "hasSalary")::int AS "salariedHeadcount",
        COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalYearlyPayCostUsd",
        COALESCE(ROUND(AVG("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "averageTotalPayUsd",
        COALESCE(ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalPayUsd") FILTER (WHERE "hasSalary"))::numeric, 2), 0) AS "medianTotalPayUsd",
        COUNT(*) FILTER (WHERE "bandStatus" = 'BELOW')::int AS "belowBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'ABOVE')::int AS "aboveBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "withinBandCount",
        COALESCE(ROUND(SUM("basePayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "basePayUsd",
        COALESCE(ROUND(SUM("bonusUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "bonusUsd",
        COALESCE(ROUND(SUM("allowancesUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "allowancesUsd",
        COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalPayUsd",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" < 40000)::int AS "spreadUnder40k",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" >= 40000 AND "totalPayUsd" < 65000)::int AS "spread40kTo65k",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" >= 65000 AND "totalPayUsd" < 90000)::int AS "spread65kTo90k",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" >= 90000 AND "totalPayUsd" < 120000)::int AS "spread90kTo120k",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" >= 120000 AND "totalPayUsd" < 160000)::int AS "spread120kTo160k",
        COUNT(*) FILTER (WHERE "hasSalary" AND "totalPayUsd" >= 160000)::int AS "spread160kPlus"
      FROM filtered_employees;
    `;

    const rows = await sequelize.query<RawDashboardKpiRow>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });

    return (
      rows[0] ?? {
        totalHeadcount: 0,
        salariedHeadcount: 0,
        totalYearlyPayCostUsd: 0,
        averageTotalPayUsd: 0,
        medianTotalPayUsd: 0,
        belowBandCount: 0,
        aboveBandCount: 0,
        withinBandCount: 0,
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
      }
    );
  },
};
