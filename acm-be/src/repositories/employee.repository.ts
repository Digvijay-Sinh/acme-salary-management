import { Op, Transaction, WhereOptions } from 'sequelize';
import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { EmployeeSalaryDetail } from '../models/EmployeeSalaryDetail';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import { AuditAction } from '../models/auditModelFactory';
import { EmployeeStatus, ListEmployeesQuery } from '../types/employee.types';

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

export const employeeRepository = {
  async findAll(query: ListEmployeesQuery = {}): Promise<Employee[]> {
    const { status, limit = 100, offset = 0 } = query;
    const where: WhereOptions | undefined = status ? { status } : undefined;

    return Employee.findAll({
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
      where,
      order: [
        ['createdAt', 'DESC'],
        ['fullName', 'ASC'],
      ],
      limit,
      offset,
    });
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
