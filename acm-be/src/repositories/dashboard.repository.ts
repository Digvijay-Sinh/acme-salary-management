import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { RawAuditRow } from '../types/auditTrail.types';
import {
  DashboardQuery,
  RawCountryPayRow,
  RawDashboardAggregatedMetrics,
  RawDashboardKpiRow,
  RawDepartmentPayRow,
  RawOrgLevelPayRow,
  RawRecentSalaryChangesRow,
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
      filtered_employees AS MATERIALIZED (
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
          END AS "bandStatus",
          CASE
            WHEN "hasSalary"
              AND "payBandId" IS NOT NULL
              AND "localMin" IS NOT NULL
              AND "localMax" IS NOT NULL
              AND "basePay" >= "localMin"
              AND "basePay" <= "localMax"
            THEN
              CASE
                WHEN "localMax" = "localMin" THEN 'MIDDLE'
                WHEN "basePay" < "localMin" + (("localMax" - "localMin") / 3.0) THEN 'BOTTOM'
                WHEN "basePay" <= "localMin" + (2.0 * ("localMax" - "localMin") / 3.0) THEN 'MIDDLE'
                ELSE 'TOP'
              END
            ELSE NULL
          END AS "bandThird"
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

const DEFAULT_KPI_ROW: RawDashboardKpiRow = {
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
};

const KPI_SELECT_SQL = `SELECT
        COUNT(*)::int AS "totalHeadcount",
        COUNT(*) FILTER (WHERE "hasSalary")::int AS "salariedHeadcount",
        COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalYearlyPayCostUsd",
        COALESCE(ROUND(AVG("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "averageTotalPayUsd",
        COALESCE(ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalPayUsd") FILTER (WHERE "hasSalary"))::numeric, 2), 0) AS "medianTotalPayUsd",
        COUNT(*) FILTER (WHERE "bandStatus" = 'BELOW')::int AS "belowBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'ABOVE')::int AS "aboveBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "withinBandCount",
        COUNT(*) FILTER (WHERE "bandThird" = 'BOTTOM')::int AS "bottomCount",
        COUNT(*) FILTER (WHERE "bandThird" = 'MIDDLE')::int AS "middleCount",
        COUNT(*) FILTER (WHERE "bandThird" = 'TOP')::int AS "topCount",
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
      FROM filtered_employees`;

const COUNTRY_PAY_SELECT_SQL = `SELECT
        "locationId"::text AS "locationId",
        "country",
        COUNT(*)::int AS "headcount",
        ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
        ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
      FROM filtered_employees
      WHERE "hasSalary" = true AND "locationId" IS NOT NULL
      GROUP BY "locationId", "country"
      ORDER BY "averagePayUsd" DESC, "country" ASC`;

const DEPARTMENT_PAY_SELECT_SQL = `SELECT
        "departmentId"::text AS "departmentId",
        "departmentCode",
        "departmentName",
        COUNT(*)::int AS "headcount",
        ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
        ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
      FROM filtered_employees
      WHERE "hasSalary" = true AND "departmentId" IS NOT NULL
      GROUP BY "departmentId", "departmentCode", "departmentName"
      ORDER BY "averagePayUsd" DESC, "departmentName" ASC`;

const ORG_LEVEL_PAY_SELECT_SQL = `SELECT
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
      ORDER BY "rankOrder" ASC, "orgLevelCode" ASC`;

export const dashboardRepository = {
  async getAggregatedMetrics(filters: DashboardQuery): Promise<RawDashboardAggregatedMetrics> {
    const rows = await queryFilteredEmployees<{
      kpis: RawDashboardKpiRow | null;
      byCountry: RawCountryPayRow[] | null;
      byDepartment: RawDepartmentPayRow[] | null;
      byOrgLevel: RawOrgLevelPayRow[] | null;
    }>(
      filters,
      `SELECT
        (SELECT row_to_json(kpi_row) FROM (${KPI_SELECT_SQL}) kpi_row) AS "kpis",
        (SELECT COALESCE(json_agg(country_row), '[]'::json) FROM (${COUNTRY_PAY_SELECT_SQL}) country_row) AS "byCountry",
        (SELECT COALESCE(json_agg(dept_row), '[]'::json) FROM (${DEPARTMENT_PAY_SELECT_SQL}) dept_row) AS "byDepartment",
        (SELECT COALESCE(json_agg(org_row), '[]'::json) FROM (${ORG_LEVEL_PAY_SELECT_SQL}) org_row) AS "byOrgLevel";`
    );

    const result = rows[0];
    return {
      kpis: result?.kpis ?? DEFAULT_KPI_ROW,
      byCountry: result?.byCountry ?? [],
      byDepartment: result?.byDepartment ?? [],
      byOrgLevel: result?.byOrgLevel ?? [],
    };
  },

  async getKpis(filters: DashboardQuery): Promise<RawDashboardKpiRow> {
    const rows = await queryFilteredEmployees<RawDashboardKpiRow>(filters, `${KPI_SELECT_SQL};`);

    return rows[0] ?? DEFAULT_KPI_ROW;
  },

  async getLatestChanges(filters: DashboardQuery): Promise<RawAuditRow[]> {
    const { whereClause, replacements } = buildFilterClauses(filters);

    const sql = `
      WITH filtered_employee_ids AS (
        SELECT e."id"
        FROM "employees" e
        LEFT JOIN "locations" l ON l."id" = e."locationId" AND l."deletedAt" IS NULL
        LEFT JOIN "departments" d ON d."id" = e."departmentId" AND d."deletedAt" IS NULL
        LEFT JOIN "orgLevels" ol ON ol."id" = e."orgLevelId" AND ol."deletedAt" IS NULL
        WHERE ${whereClause}
      ),
      recent_audit AS (
        SELECT
          a."auditId"::text AS "auditId",
          a."entityId"::text AS "entityId",
          'Employee'::text AS "recordType",
          'employeesAudit'::text AS "sourceTable",
          a."action"::text AS "rawAction",
          a."action"::text AS "action",
          a."oldValues",
          a."newValues",
          a."changedBy"::text AS "changedBy",
          a."changedAt"
        FROM "employeesAudit" a
        INNER JOIN filtered_employee_ids fe ON fe."id"::text = a."entityId"::text

        UNION ALL

        SELECT
          a."auditId"::text AS "auditId",
          COALESCE(a."newValues"->>'employeeId', a."oldValues"->>'employeeId', a."entityId"::text) AS "entityId",
          'Employee'::text AS "recordType",
          'employeeSalaryDetailsAudit'::text AS "sourceTable",
          a."action"::text AS "rawAction",
          'SALARY_CHANGE'::text AS "action",
          a."oldValues",
          a."newValues",
          a."changedBy"::text AS "changedBy",
          a."changedAt"
        FROM "employeeSalaryDetailsAudit" a
        INNER JOIN filtered_employee_ids fe
          ON fe."id"::text = COALESCE(a."newValues"->>'employeeId', a."oldValues"->>'employeeId')
      )
      SELECT
        u."auditId",
        u."entityId",
        u."recordType",
        u."sourceTable",
        u."rawAction",
        u."action",
        u."oldValues",
        u."newValues",
        u."changedBy",
        u."changedAt",
        hr."fullName" AS "actorName",
        hr."email" AS "actorEmail"
      FROM recent_audit u
      LEFT JOIN "hrEmployees" hr ON hr."id"::text = u."changedBy"
      ORDER BY u."changedAt" DESC, u."auditId" DESC
      LIMIT 5;
    `;

    return sequelize.query<RawAuditRow>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });
  },

  async getRecentSalaryChanges(filters: DashboardQuery): Promise<RawRecentSalaryChangesRow> {
    const { whereClause, replacements } = buildFilterClauses(filters);

    const sql = `
      WITH salary_revisions AS (
        SELECT
          s."createdAt",
          (
            COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric
            / NULLIF(COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric, 0)
          ) AS "totalPayUsd",
          LAG(
            COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric
            / NULLIF(COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric, 0)
          ) OVER (
            PARTITION BY s."employeeId"
            ORDER BY s."effectiveFrom" ASC, s."createdAt" ASC, s."id" ASC
          ) AS "prevTotalPayUsd"
        FROM "employeeSalaryDetails" s
        INNER JOIN "employees" e ON e."id" = s."employeeId"
        LEFT JOIN "locations" l ON l."id" = e."locationId" AND l."deletedAt" IS NULL
        LEFT JOIN "departments" d ON d."id" = e."departmentId" AND d."deletedAt" IS NULL
        LEFT JOIN "orgLevels" ol ON ol."id" = e."orgLevelId" AND ol."deletedAt" IS NULL
        LEFT JOIN "currencies" salCur ON salCur."code" = s."currencyCode" AND salCur."deletedAt" IS NULL
        LEFT JOIN "currencies" locCur ON locCur."code" = l."currencyCode" AND locCur."deletedAt" IS NULL
        WHERE ${whereClause}
          AND s."deletedAt" IS NULL
      )
      SELECT
        COUNT(*)::int AS "changeCount",
        COALESCE(ROUND(SUM("totalPayUsd" - "prevTotalPayUsd"), 2), 0) AS "netCostDeltaUsd"
      FROM salary_revisions
      WHERE "createdAt" >= NOW() - INTERVAL '30 days'
        AND "prevTotalPayUsd" IS NOT NULL
        AND "totalPayUsd" IS NOT NULL;
    `;

    const rows = await sequelize.query<RawRecentSalaryChangesRow>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });

    return (
      rows[0] ?? {
        changeCount: 0,
        netCostDeltaUsd: 0,
      }
    );
  },

  async getPayByCountry(filters: DashboardQuery): Promise<RawCountryPayRow[]> {
    return queryFilteredEmployees<RawCountryPayRow>(filters, `${COUNTRY_PAY_SELECT_SQL};`);
  },

  async getPayByDepartment(filters: DashboardQuery): Promise<RawDepartmentPayRow[]> {
    return queryFilteredEmployees<RawDepartmentPayRow>(filters, `${DEPARTMENT_PAY_SELECT_SQL};`);
  },

  async getPayByOrgLevel(filters: DashboardQuery): Promise<RawOrgLevelPayRow[]> {
    return queryFilteredEmployees<RawOrgLevelPayRow>(filters, `${ORG_LEVEL_PAY_SELECT_SQL};`);
  },
};
