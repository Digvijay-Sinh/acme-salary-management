import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { RawAuditRow } from '../types/auditTrail.types';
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
      )
      SELECT
        COUNT(*)::int AS "totalHeadcount",
        COUNT(*) FILTER (WHERE "hasSalary")::int AS "salariedHeadcount",
        COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalYearlyPayCostUsd",
        COALESCE(ROUND(AVG("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "averageTotalPayUsd",
        COALESCE(ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalPayUsd") FILTER (WHERE "hasSalary"))::numeric, 2), 0) AS "medianTotalPayUsd",
        COUNT(*) FILTER (WHERE "bandStatus" = 'BELOW')::int AS "belowBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'ABOVE')::int AS "aboveBandCount",
        COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "withinBandCount"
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
      }
    );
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
};
