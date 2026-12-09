import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import {
  AuditActor,
  AuditRecordType,
  AuditReferenceLookups,
  AuditSortOrder,
  RawAuditRow,
} from '../types/auditTrail.types';

const UNIFIED_AUDIT_CTE = `
WITH unified_audit AS (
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

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'OrgLevelPayBand'::text AS "recordType",
    'orgLevelPayBandsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "orgLevelPayBandsAudit" a

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'JobGroup'::text AS "recordType",
    'jobGroupsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "jobGroupsAudit" a

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'OrgLevel'::text AS "recordType",
    'orgLevelsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "orgLevelsAudit" a

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'Location'::text AS "recordType",
    'locationsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "locationsAudit" a

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'Department'::text AS "recordType",
    'departmentsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "departmentsAudit" a

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'Currency'::text AS "recordType",
    'currenciesAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "currenciesAudit" a
)
`;

export interface RepositoryAuditFilter {
  recordType?: AuditRecordType;
  action?: string;
  changedBy?: string;
  entityId?: string;
  fromDate?: Date;
  toDate?: Date;
}

const MAX_AUDIT_ROWS = 2000;

function buildUnifiedSelectSql(whereClause: string, direction: 'ASC' | 'DESC', limit?: number): string {
  const limitClause = limit ? `LIMIT ${limit}` : '';
  return `
    ${UNIFIED_AUDIT_CTE}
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
    FROM unified_audit u
    LEFT JOIN "hrEmployees" hr ON hr."id"::text = u."changedBy"
    ${whereClause}
    ORDER BY u."changedAt" ${direction}
    ${limitClause}
  `;
}

export const auditTrailRepository = {
  async findEvents(filter: RepositoryAuditFilter = {}): Promise<RawAuditRow[]> {
    const conditions: string[] = [];
    const replacements: Record<string, unknown> = {};

    if (filter.recordType) {
      conditions.push('u."recordType" = :recordType');
      replacements.recordType = filter.recordType;
    }

    if (filter.action) {
      conditions.push('u."action" = :action');
      replacements.action = filter.action;
    }

    if (filter.changedBy) {
      conditions.push('u."changedBy" = :changedBy');
      replacements.changedBy = filter.changedBy;
    }

    if (filter.entityId) {
      conditions.push('u."entityId" = :entityId');
      replacements.entityId = filter.entityId;
    }

    if (filter.fromDate) {
      conditions.push('u."changedAt" >= :fromDate');
      replacements.fromDate = filter.fromDate;
    }

    if (filter.toDate) {
      conditions.push('u."changedAt" <= :toDate');
      replacements.toDate = filter.toDate;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = buildUnifiedSelectSql(whereClause, 'DESC', MAX_AUDIT_ROWS);

    return sequelize.query<RawAuditRow>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });
  },

  async findTimeline(
    recordType: AuditRecordType,
    entityId: string,
    sortOrder: AuditSortOrder = 'desc'
  ): Promise<RawAuditRow[]> {
    const direction = sortOrder === 'asc' ? 'ASC' : 'DESC';
    const sql = buildUnifiedSelectSql(
      'WHERE u."recordType" = :recordType AND u."entityId" = :entityId',
      direction,
      MAX_AUDIT_ROWS
    );

    return sequelize.query<RawAuditRow>(sql, {
      replacements: { recordType, entityId },
      type: QueryTypes.SELECT,
    });
  },

  async findDistinctActors(): Promise<AuditActor[]> {
    const sql = `
      ${UNIFIED_AUDIT_CTE}
      SELECT DISTINCT
        hr."id"::text AS "id",
        hr."fullName",
        hr."email"
      FROM unified_audit u
      INNER JOIN "hrEmployees" hr ON hr."id"::text = u."changedBy"
      ORDER BY hr."fullName" ASC
    `;

    return sequelize.query<AuditActor>(sql, {
      type: QueryTypes.SELECT,
    });
  },

  async loadReferenceLookups(): Promise<AuditReferenceLookups> {
    const [employees, orgLevels, jobGroups, departments, locations] = await Promise.all([
      Employee.findAll({ attributes: ['id', 'fullName', 'employeeCode'], paranoid: false }),
      OrgLevel.findAll({ attributes: ['id', 'code', 'name'], paranoid: false }),
      JobGroup.findAll({ attributes: ['id', 'name'], paranoid: false }),
      Department.findAll({ attributes: ['id', 'name'], paranoid: false }),
      Location.findAll({ attributes: ['id', 'country'], paranoid: false }),
    ]);

    return {
      employees: Object.fromEntries(
        employees.map((e) => [e.id, e.fullName || e.employeeCode || e.id])
      ),
      orgLevels: Object.fromEntries(orgLevels.map((o) => [o.id, `${o.code} · ${o.name}`])),
      jobGroups: Object.fromEntries(jobGroups.map((j) => [j.id, j.name])),
      departments: Object.fromEntries(departments.map((d) => [d.id, d.name])),
      locations: Object.fromEntries(locations.map((l) => [l.id, l.country])),
    };
  },
};
