import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import {
  DashboardQuery,
  RawCountryPayRow,
  RawDashboardKpiRow,
  RawDepartmentPayRow,
  RawOrgLevelPayRow,
} from '../types/dashboard.types';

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

function buildFilteredEmployeesCte(whereClause: string): string {
  return `
      WITH base_employees AS (
        SELECT
          e."id",
          l."id" AS "locationId",
          l."country" AS "country",
          d."id" AS "departmentId",
          d."code" AS "departmentCode",
          d."name" AS "departmentName",
          ol."id" AS "orgLevelId",
          ol."code" AS "orgLevelCode",
          ol."name" AS "orgLevelName",
          ol."rankOrder" AS "rankOrder",
          (s."id" IS NOT NULL AND rate."exchangeRate" > 0) AS "hasSalary",
          rate."exchangeRate",
          s."basePay"::numeric AS "basePay",
          COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric AS "totalPay",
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
          "locationId",
          "country",
          "departmentId",
          "departmentCode",
          "departmentName",
          "orgLevelId",
          "orgLevelCode",
          "orgLevelName",
          "rankOrder",
          "hasSalary",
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
      )`;
}

async function queryFilteredEmployees<T extends object>(
  filters: DashboardQuery,
  selectSql: string
): Promise<T[]> {
  const { whereClause, replacements } = buildFilterClauses(filters);

  const sql = `
      ${buildFilteredEmployeesCte(whereClause)}
      ${selectSql}
    `;

  return sequelize.query<T>(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
}

export const dashboardRepository = {
  async getKpis(filters: DashboardQuery): Promise<RawDashboardKpiRow> {
    const rows = await queryFilteredEmployees<RawDashboardKpiRow>(
      filters,
      `SELECT
        COUNT(*)::int AS "totalHeadcount",
        COUNT(*) FILTER (WHERE "hasSalary")::int AS "salariedHeadcount",
        COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalYearlyPayCostUsd",
        COALESCE(ROUND(AVG("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "averageTotalPayUsd",
        COALESCE(ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalPayUsd") FILTER (WHERE "hasSalary"))::numeric, 2), 0) AS "medianTotalPayUsd",
        COUNT(*) FILTER (WHERE "bandStatus" = 'BELOW')::int AS "belowBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'ABOVE')::int AS "aboveBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "withinBandCount"
      FROM filtered_employees;`
    );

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
      }
    );
  },

  async getPayByCountry(filters: DashboardQuery): Promise<RawCountryPayRow[]> {
    return queryFilteredEmployees<RawCountryPayRow>(
      filters,
      `SELECT
        "locationId"::text AS "locationId",
        "country",
        COUNT(*)::int AS "headcount",
        ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
        ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
      FROM filtered_employees
      WHERE "hasSalary" = true AND "locationId" IS NOT NULL
      GROUP BY "locationId", "country"
      ORDER BY "averagePayUsd" DESC, "country" ASC;`
    );
  },

  async getPayByDepartment(filters: DashboardQuery): Promise<RawDepartmentPayRow[]> {
    return queryFilteredEmployees<RawDepartmentPayRow>(
      filters,
      `SELECT
        "departmentId"::text AS "departmentId",
        "departmentCode",
        "departmentName",
        COUNT(*)::int AS "headcount",
        ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
        ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
      FROM filtered_employees
      WHERE "hasSalary" = true AND "departmentId" IS NOT NULL
      GROUP BY "departmentId", "departmentCode", "departmentName"
      ORDER BY "averagePayUsd" DESC, "departmentName" ASC;`
    );
  },

  async getPayByOrgLevel(filters: DashboardQuery): Promise<RawOrgLevelPayRow[]> {
    return queryFilteredEmployees<RawOrgLevelPayRow>(
      filters,
      `SELECT
        "orgLevelId"::text AS "orgLevelId",
        "orgLevelCode",
        "orgLevelName",
        "rankOrder"::int AS "rankOrder",
        COUNT(*)::int AS "headcount",
        ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
        ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
      FROM filtered_employees
      WHERE "hasSalary" = true AND "orgLevelId" IS NOT NULL
      GROUP BY "orgLevelId", "orgLevelCode", "orgLevelName", "rankOrder"
      ORDER BY "rankOrder" ASC, "orgLevelCode" ASC;`
    );
  },
};
