import { Op, QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { EmployeeSalaryDetail } from '../models/EmployeeSalaryDetail';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import { AuditAction } from '../models/auditModelFactory';
import {
  EmployeeSortBy,
  EmployeeSortOrder,
  EmployeeStatus,
  EmployeeSummaryDto,
  ListEmployeesQuery,
} from '../types/employee.types';

const EMPLOYEE_ATTRIBUTES = [
  'id',
  'employeeCode',
  'fullName',
  'email',
  'jobTitle',
  'departmentId',
  'orgLevelId',
  'jobGroupId',
  'locationId',
  'status',
  'joinedAt',
  'leftAt',
  'createdAt',
  'updatedAt',
] as const;

const SALARY_ATTRIBUTES = [
  'id',
  'employeeId',
  'currencyCode',
  'basePay',
  'bonus',
  'allowances',
  'totalPay',
  'isCurrent',
  'effectiveFrom',
  'effectiveTo',
  'createdAt',
  'updatedAt',
] as const;

const SALARY_CURRENCY_INCLUDE = {
  model: Currency,
  as: 'currency',
  attributes: ['code', 'name', 'symbol', 'usdExchangeRate'],
};

const MASTER_INCLUDES = [
  {
    model: Department,
    as: 'department',
    attributes: ['id', 'code', 'name'],
  },
  {
    model: OrgLevel,
    as: 'orgLevel',
    attributes: ['id', 'code', 'name', 'rankOrder'],
  },
  {
    model: JobGroup,
    as: 'jobGroup',
    attributes: ['id', 'code', 'name'],
  },
  {
    model: Location,
    as: 'location',
    attributes: ['id', 'country', 'payMultiplier', 'currencyCode'],
    include: [
      {
        model: Currency,
        as: 'currency',
        attributes: ['code', 'name', 'symbol', 'usdExchangeRate'],
      },
    ],
  },
];

export interface CreateEmployeeRecord {
  employeeCode: string;
  fullName: string;
  email: string | null;
  jobTitle: string | null;
  departmentId: string;
  orgLevelId: string;
  jobGroupId: string;
  locationId: string;
  status: EmployeeStatus;
  joinedAt: string | null;
}

export interface UpdateEmployeeRecord {
  employeeCode?: string;
  fullName?: string;
  email?: string | null;
  jobTitle?: string | null;
  departmentId?: string;
  orgLevelId?: string;
  jobGroupId?: string;
  locationId?: string;
  status?: EmployeeStatus;
  joinedAt?: string | null;
  leftAt?: string | null;
}

export interface CreateSalaryDetailRecord {
  employeeId: string;
  currencyCode: string;
  basePay: string;
  bonus: string;
  allowances: string;
  isCurrent: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const BAND_STATUS_SQL = `
  CASE
    WHEN pb."id" IS NULL OR sal."id" IS NULL OR COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate") IS NULL THEN NULL
    WHEN sal."basePay" < ROUND((pb."minBasePayUsd" * loc."payMultiplier" * COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate"))::numeric, 2) THEN 'BELOW'
    WHEN sal."basePay" > ROUND((pb."maxBasePayUsd" * loc."payMultiplier" * COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate"))::numeric, 2) THEN 'ABOVE'
    ELSE 'WITHIN'
  END
`;

const DIRECTORY_FROM_SQL = `
  FROM "employees" e
  INNER JOIN "departments" dept ON dept."id" = e."departmentId" AND dept."deletedAt" IS NULL
  INNER JOIN "orgLevels" ol ON ol."id" = e."orgLevelId" AND ol."deletedAt" IS NULL
  INNER JOIN "locations" loc ON loc."id" = e."locationId" AND loc."deletedAt" IS NULL
  LEFT JOIN "currencies" locCur ON locCur."code" = loc."currencyCode" AND locCur."deletedAt" IS NULL
  LEFT JOIN "employeeSalaryDetails" sal ON sal."employeeId" = e."id" AND sal."isCurrent" = true AND sal."deletedAt" IS NULL
  LEFT JOIN "currencies" salCur ON salCur."code" = sal."currencyCode" AND salCur."deletedAt" IS NULL
  LEFT JOIN "orgLevelPayBands" pb ON pb."orgLevelId" = e."orgLevelId" AND pb."jobGroupId" = e."jobGroupId" AND pb."deletedAt" IS NULL
`;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function resolveSortClause(
  sortBy: EmployeeSortBy = 'createdAt',
  sortOrder?: EmployeeSortOrder
): string {
  const dir = (sortOrder ?? (sortBy === 'createdAt' ? 'desc' : 'asc')).toUpperCase();
  switch (sortBy) {
    case 'name':
      return `e."fullName" ${dir}, e."employeeCode" ASC`;
    case 'employeeCode':
      return `e."employeeCode" ${dir}, e."fullName" ASC`;
    case 'salary':
      return `(COALESCE(sal."totalPay", 0) / NULLIF(COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate", 1), 0)) ${dir}, e."fullName" ASC`;
    case 'level':
      return `ol."rankOrder" ${dir}, e."fullName" ASC`;
    case 'joinedAt':
      return `e."joinedAt" ${dir} NULLS LAST, e."fullName" ASC`;
    case 'createdAt':
    default:
      return `e."createdAt" ${dir}, e."fullName" ASC`;
  }
}

interface SummaryRow {
  activeCount: string;
  leftCount: string;
  allBandCount: string;
  withinCount: string;
  belowCount: string;
  aboveCount: string;
}

export const employeeRepository = {
  async findDirectory(
    query: ListEmployeesQuery = {}
  ): Promise<{ employees: Employee[]; summary: EmployeeSummaryDto }> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const offset = (page - 1) * pageSize;
    const status = query.status || 'ACTIVE';

    const baseClauses: string[] = ['e."deletedAt" IS NULL'];
    const replacements: Record<string, unknown> = {
      limit: pageSize,
      offset,
    };

    if (query.search?.trim()) {
      replacements.searchPattern = `%${escapeLikePattern(query.search.trim())}%`;
      baseClauses.push(
        `(e."fullName" ILIKE :searchPattern ESCAPE '\\' OR e."employeeCode" ILIKE :searchPattern ESCAPE '\\' OR COALESCE(e."jobTitle", '') ILIKE :searchPattern ESCAPE '\\')`
      );
    }

    if (query.country?.trim()) {
      const country = query.country.trim();
      replacements.country = country;
      if (UUID_REGEX.test(country)) {
        baseClauses.push('e."locationId" = :country');
      } else {
        baseClauses.push('LOWER(loc."country") = LOWER(:country)');
      }
    }

    if (query.department?.trim()) {
      const department = query.department.trim();
      replacements.department = department;
      if (UUID_REGEX.test(department)) {
        baseClauses.push('e."departmentId" = :department');
      } else {
        baseClauses.push('(LOWER(dept."code") = LOWER(:department) OR LOWER(dept."name") = LOWER(:department))');
      }
    }

    if (query.level?.trim()) {
      const level = query.level.trim();
      replacements.level = level;
      if (UUID_REGEX.test(level)) {
        baseClauses.push('e."orgLevelId" = :level');
      } else {
        baseClauses.push('(LOWER(ol."code") = LOWER(:level) OR LOWER(ol."name") = LOWER(:level))');
      }
    }

    const baseWhereSql = `WHERE ${baseClauses.join(' AND ')}`;
    const statusMatchesSql =
      status === 'ALL' ? 'TRUE' : 'e."status" = :statusFilter';
    if (status !== 'ALL') {
      replacements.statusFilter = status;
    }

    const pageClauses = [...baseClauses];
    if (status !== 'ALL') {
      pageClauses.push('e."status" = :statusFilter');
    }
    if (query.band) {
      replacements.bandFilter = query.band;
      pageClauses.push(`(${BAND_STATUS_SQL}) = :bandFilter`);
    }

    const pageWhereSql = `WHERE ${pageClauses.join(' AND ')}`;
    const orderSql = resolveSortClause(query.sortBy, query.sortOrder);

    const summarySql = `
      SELECT
        COUNT(*) FILTER (WHERE e."status" = 'ACTIVE') AS "activeCount",
        COUNT(*) FILTER (WHERE e."status" = 'LEFT') AS "leftCount",
        COUNT(*) FILTER (WHERE ${statusMatchesSql}) AS "allBandCount",
        COUNT(*) FILTER (WHERE ${statusMatchesSql} AND (${BAND_STATUS_SQL}) = 'WITHIN') AS "withinCount",
        COUNT(*) FILTER (WHERE ${statusMatchesSql} AND (${BAND_STATUS_SQL}) = 'BELOW') AS "belowCount",
        COUNT(*) FILTER (WHERE ${statusMatchesSql} AND (${BAND_STATUS_SQL}) = 'ABOVE') AS "aboveCount"
      ${DIRECTORY_FROM_SQL}
      ${baseWhereSql}
    `;

    const pageIdsSql = `
      SELECT e."id"
      ${DIRECTORY_FROM_SQL}
      ${pageWhereSql}
      ORDER BY ${orderSql}
      LIMIT :limit OFFSET :offset
    `;

    const [summaryRows, idRows] = await Promise.all([
      sequelize.query<SummaryRow>(summarySql, {
        replacements,
        type: QueryTypes.SELECT,
      }),
      sequelize.query<{ id: string }>(pageIdsSql, {
        replacements,
        type: QueryTypes.SELECT,
      }),
    ]);

    const summaryRow = summaryRows[0];
    const summary: EmployeeSummaryDto = {
      activeCount: Number(summaryRow?.activeCount ?? 0),
      leftCount: Number(summaryRow?.leftCount ?? 0),
      bandCounts: {
        all: Number(summaryRow?.allBandCount ?? 0),
        within: Number(summaryRow?.withinCount ?? 0),
        below: Number(summaryRow?.belowCount ?? 0),
        above: Number(summaryRow?.aboveCount ?? 0),
      },
    };

    const ids = idRows.map((row) => row.id);
    if (ids.length === 0) {
      return { employees: [], summary };
    }

    const employees = await Employee.findAll({
      attributes: [...EMPLOYEE_ATTRIBUTES],
      include: [
        ...MASTER_INCLUDES,
        {
          model: EmployeeSalaryDetail,
          as: 'salaryDetails',
          attributes: [...SALARY_ATTRIBUTES],
          include: [SALARY_CURRENCY_INCLUDE],
          where: { isCurrent: true },
          required: false,
        },
      ],
      where: { id: { [Op.in]: ids } },
    });

    const byId = new Map(employees.map((emp) => [emp.id, emp]));
    const ordered = ids
      .map((id) => byId.get(id))
      .filter((emp): emp is Employee => Boolean(emp));

    return { employees: ordered, summary };
  },

  async findById(id: string, transaction?: Transaction): Promise<Employee | null> {
    return Employee.findByPk(id, {
      attributes: [...EMPLOYEE_ATTRIBUTES],
      include: [
        ...MASTER_INCLUDES,
        {
          model: EmployeeSalaryDetail,
          as: 'salaryDetails',
          attributes: [...SALARY_ATTRIBUTES],
          include: [SALARY_CURRENCY_INCLUDE],
          required: false,
        },
      ],
      order: [
        [{ model: EmployeeSalaryDetail, as: 'salaryDetails' }, 'isCurrent', 'DESC'],
        [{ model: EmployeeSalaryDetail, as: 'salaryDetails' }, 'effectiveFrom', 'DESC'],
        [{ model: EmployeeSalaryDetail, as: 'salaryDetails' }, 'createdAt', 'DESC'],
      ],
      transaction,
    });
  },

  async findByEmployeeCode(
    employeeCode: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<Employee | null> {
    return Employee.findOne({
      attributes: ['id', 'employeeCode'],
      where: excludeId
        ? { employeeCode: { [Op.iLike]: employeeCode }, id: { [Op.ne]: excludeId } }
        : { employeeCode: { [Op.iLike]: employeeCode } },
      transaction,
    });
  },

  async findByEmail(
    email: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<Employee | null> {
    return Employee.findOne({
      attributes: ['id', 'email'],
      where: excludeId
        ? { email: { [Op.iLike]: email }, id: { [Op.ne]: excludeId } }
        : { email: { [Op.iLike]: email } },
      transaction,
    });
  },

  async createEmployee(
    data: CreateEmployeeRecord,
    transaction: Transaction
  ): Promise<Employee> {
    return Employee.create(data, { transaction });
  },

  async updateEmployee(
    employee: Employee,
    data: UpdateEmployeeRecord,
    transaction: Transaction,
    options?: { auditAction?: AuditAction }
  ): Promise<Employee> {
    return employee.update(data, {
      transaction,
      auditAction: options?.auditAction,
    });
  },

  async createSalaryDetail(
    data: CreateSalaryDetailRecord,
    transaction: Transaction
  ): Promise<EmployeeSalaryDetail> {
    return EmployeeSalaryDetail.create(data, { transaction });
  },

  async closeSalaryDetail(
    salaryDetail: EmployeeSalaryDetail,
    effectiveTo: string,
    transaction: Transaction
  ): Promise<EmployeeSalaryDetail> {
    return salaryDetail.update(
      {
        isCurrent: false,
        effectiveTo,
      },
      { transaction }
    );
  },
};
