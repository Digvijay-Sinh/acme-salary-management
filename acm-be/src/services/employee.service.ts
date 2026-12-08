import { Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { ConflictError, NotFoundError } from '../errors';
import { Employee } from '../models/Employee';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { currencyRepository } from '../repositories/currency.repository';
import { departmentRepository } from '../repositories/department.repository';
import {
  employeeRepository,
  UpdateEmployeeRecord,
} from '../repositories/employee.repository';
import { jobGroupRepository } from '../repositories/jobGroup.repository';
import { locationRepository } from '../repositories/location.repository';
import { orgLevelRepository } from '../repositories/orgLevel.repository';
import { payBandRepository } from '../repositories/payBand.repository';
import {
  CreateEmployeeInput,
  EmployeeDto,
  ListEmployeesQuery,
  ListEmployeesResult,
  UpdateEmployeeInput,
} from '../types/employee.types';
import { toEmployeeDto } from './employee.mapper';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeOptionalString(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function hydrateEmployeeWithBand(
  employeeId: string,
  orgLevelId: string,
  jobGroupId: string,
  transaction: Transaction
): Promise<{ employee: Employee | null; payBand: OrgLevelPayBand | null }> {
  const [employee, payBand] = await Promise.all([
    employeeRepository.findById(employeeId, transaction),
    payBandRepository.findByPair(orgLevelId, jobGroupId, transaction),
  ]);
  return { employee, payBand };
}

async function assertMastersExist(
  refs: {
    departmentId?: string;
    orgLevelId?: string;
    jobGroupId?: string;
    locationId?: string;
    currencyCode?: string;
  },
  transaction: Transaction
): Promise<void> {
  const [department, orgLevel, jobGroup, location, currency] = await Promise.all([
    refs.departmentId ? departmentRepository.findById(refs.departmentId, transaction) : null,
    refs.orgLevelId ? orgLevelRepository.findById(refs.orgLevelId, transaction) : null,
    refs.jobGroupId ? jobGroupRepository.findById(refs.jobGroupId, transaction) : null,
    refs.locationId ? locationRepository.findById(refs.locationId, transaction) : null,
    refs.currencyCode ? currencyRepository.findByCode(refs.currencyCode, transaction) : null,
  ]);

  if (refs.departmentId && !department) {
    throw new NotFoundError('Department not found', 'DEPARTMENT_NOT_FOUND');
  }
  if (refs.orgLevelId && !orgLevel) {
    throw new NotFoundError('Org level not found', 'ORG_LEVEL_NOT_FOUND');
  }
  if (refs.jobGroupId && !jobGroup) {
    throw new NotFoundError('Job group not found', 'JOB_GROUP_NOT_FOUND');
  }
  if (refs.locationId && !location) {
    throw new NotFoundError('Location not found', 'LOCATION_NOT_FOUND');
  }
  if (refs.currencyCode && !currency) {
    throw new NotFoundError('Currency not found', 'CURRENCY_NOT_FOUND');
  }
}

async function assertUniqueIdentifiers(
  employeeCode: string | undefined,
  email: string | null | undefined,
  excludeId: string | undefined,
  transaction: Transaction
): Promise<void> {
  if (employeeCode) {
    const existingCode = await employeeRepository.findByEmployeeCode(
      employeeCode,
      excludeId,
      transaction
    );
    if (existingCode) {
      throw new ConflictError(
        `Employee ID "${employeeCode}" already exists`,
        'EMPLOYEE_CODE_CONFLICT'
      );
    }
  }

  if (email) {
    const existingEmail = await employeeRepository.findByEmail(
      email,
      excludeId,
      transaction
    );
    if (existingEmail) {
      throw new ConflictError(
        `Work email "${email}" already exists`,
        'EMPLOYEE_EMAIL_CONFLICT'
      );
    }
  }
}

function buildEmployeePatch(
  existing: Employee,
  input: UpdateEmployeeInput,
  nextEmployeeCode: string | undefined,
  nextEmail: string | null | undefined
): UpdateEmployeeRecord {
  const patch: UpdateEmployeeRecord = {};
  if (nextEmployeeCode !== undefined && nextEmployeeCode !== existing.employeeCode) {
    patch.employeeCode = nextEmployeeCode;
  }
  if (input.fullName !== undefined) {
    const trimmedName = input.fullName.trim();
    if (trimmedName !== existing.fullName) {
      patch.fullName = trimmedName;
    }
  }
  if (nextEmail !== undefined && nextEmail !== existing.email) {
    patch.email = nextEmail;
  }
  if (input.jobTitle !== undefined) {
    const nextJobTitle = normalizeOptionalString(input.jobTitle);
    if (nextJobTitle !== existing.jobTitle) {
      patch.jobTitle = nextJobTitle;
    }
  }
  if (input.departmentId !== undefined && input.departmentId !== existing.departmentId) {
    patch.departmentId = input.departmentId;
  }
  if (input.orgLevelId !== undefined && input.orgLevelId !== existing.orgLevelId) {
    patch.orgLevelId = input.orgLevelId;
  }
  if (input.jobGroupId !== undefined && input.jobGroupId !== existing.jobGroupId) {
    patch.jobGroupId = input.jobGroupId;
  }
  if (input.locationId !== undefined && input.locationId !== existing.locationId) {
    patch.locationId = input.locationId;
  }
  if (input.joinedAt !== undefined) {
    const nextJoinedAt = normalizeOptionalString(input.joinedAt);
    if (nextJoinedAt !== existing.joinedAt) {
      patch.joinedAt = nextJoinedAt;
    }
  }
  return patch;
}

export const employeeService = {
  async listEmployees(query: ListEmployeesQuery = {}): Promise<ListEmployeesResult> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const [{ employees, summary }, payBands] = await Promise.all([
      employeeRepository.findDirectory({ ...query, page, pageSize }),
      payBandRepository.findAll({ limit: 10000, offset: 0 }),
    ]);

    const bandByPair = new Map<string, OrgLevelPayBand>();
    for (const band of payBands) {
      bandByPair.set(`${band.orgLevelId}:${band.jobGroupId}`, band);
    }

    const totalCount =
      query.band === 'BELOW'
        ? summary.bandCounts.below
        : query.band === 'WITHIN'
          ? summary.bandCounts.within
          : query.band === 'ABOVE'
            ? summary.bandCounts.above
            : summary.bandCounts.all;

    return {
      employees: employees.map((emp) =>
        toEmployeeDto(emp, bandByPair.get(`${emp.orgLevelId}:${emp.jobGroupId}`), false)
      ),
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize),
      },
      summary,
    };
  },

  async getEmployeeById(id: string): Promise<EmployeeDto> {
    const employee = await employeeRepository.findById(id);
    if (!employee) {
      throw new NotFoundError('Employee not found', 'EMPLOYEE_NOT_FOUND');
    }

    const payBand = await payBandRepository.findByPair(
      employee.orgLevelId,
      employee.jobGroupId
    );

    return toEmployeeDto(employee, payBand, true);
  },

  async createEmployee(input: CreateEmployeeInput): Promise<EmployeeDto> {
    const employeeCode = input.employeeCode.trim();
    const fullName = input.fullName.trim();
    const email = normalizeOptionalString(input.email)?.toLowerCase() ?? null;
    const jobTitle = normalizeOptionalString(input.jobTitle);
    const joinedAt = normalizeOptionalString(input.joinedAt);
    const currencyCode = input.currencyCode.trim().toUpperCase();
    const bonus = input.bonus ?? 0;
    const allowances = input.allowances ?? 0;

    const { employee, payBand } = await sequelize.transaction(async (transaction) => {
      await assertMastersExist(
        {
          departmentId: input.departmentId,
          orgLevelId: input.orgLevelId,
          jobGroupId: input.jobGroupId,
          locationId: input.locationId,
          currencyCode,
        },
        transaction
      );

      await assertUniqueIdentifiers(employeeCode, email, undefined, transaction);

      const created = await employeeRepository.createEmployee(
        {
          employeeCode,
          fullName,
          email,
          jobTitle,
          departmentId: input.departmentId,
          orgLevelId: input.orgLevelId,
          jobGroupId: input.jobGroupId,
          locationId: input.locationId,
          status: 'ACTIVE',
          joinedAt,
        },
        transaction
      );

      await employeeRepository.createSalaryDetail(
        {
          employeeId: created.id,
          currencyCode,
          basePay: input.basePay.toFixed(2),
          bonus: bonus.toFixed(2),
          allowances: allowances.toFixed(2),
          isCurrent: true,
          effectiveFrom: joinedAt ?? todayIsoDate(),
          effectiveTo: null,
        },
        transaction
      );

      const hydrated = await hydrateEmployeeWithBand(
        created.id,
        input.orgLevelId,
        input.jobGroupId,
        transaction
      );
      return { employee: hydrated.employee ?? created, payBand: hydrated.payBand };
    });

    return toEmployeeDto(employee, payBand, true);
  },

  async updateEmployee(id: string, input: UpdateEmployeeInput): Promise<EmployeeDto> {
    const { employee, payBand } = await sequelize.transaction(async (transaction) => {
      const existing = await employeeRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Employee not found', 'EMPLOYEE_NOT_FOUND');
      }
      if (existing.status === 'LEFT') {
        throw new ConflictError(
          'Cannot edit an employee who has already been marked as left',
          'EMPLOYEE_ALREADY_LEFT'
        );
      }

      const nextCurrencyCode =
        input.currencyCode !== undefined
          ? input.currencyCode.trim().toUpperCase()
          : undefined;

      await assertMastersExist(
        {
          departmentId: input.departmentId,
          orgLevelId: input.orgLevelId,
          jobGroupId: input.jobGroupId,
          locationId: input.locationId,
          currencyCode: nextCurrencyCode,
        },
        transaction
      );

      const nextEmployeeCode =
        input.employeeCode !== undefined ? input.employeeCode.trim() : undefined;
      const nextEmail =
        input.email !== undefined
          ? normalizeOptionalString(input.email)?.toLowerCase() ?? null
          : undefined;

      await assertUniqueIdentifiers(
        nextEmployeeCode && nextEmployeeCode !== existing.employeeCode
          ? nextEmployeeCode
          : undefined,
        nextEmail !== undefined && nextEmail !== existing.email ? nextEmail : undefined,
        id,
        transaction
      );

      const employeePatch = buildEmployeePatch(
        existing,
        input,
        nextEmployeeCode,
        nextEmail
      );
      if (Object.keys(employeePatch).length > 0) {
        await employeeRepository.updateEmployee(existing, employeePatch, transaction);
      }

      const currentSalary =
        existing.salaryDetails?.find((detail) => detail.isCurrent) ?? null;
      const hasCompInput =
        nextCurrencyCode !== undefined ||
        input.basePay !== undefined ||
        input.bonus !== undefined ||
        input.allowances !== undefined;

      if (hasCompInput) {
        const targetCurrency =
          nextCurrencyCode ??
          currentSalary?.currencyCode ??
          existing.location?.currencyCode ??
          'USD';
        const targetBase =
          input.basePay ?? (currentSalary ? Number(currentSalary.basePay) : 0);
        const targetBonus =
          input.bonus ?? (currentSalary ? Number(currentSalary.bonus) : 0);
        const targetAllowances =
          input.allowances ??
          (currentSalary ? Number(currentSalary.allowances) : 0);

        const compChanged =
          !currentSalary ||
          targetCurrency !== currentSalary.currencyCode ||
          targetBase !== Number(currentSalary.basePay) ||
          targetBonus !== Number(currentSalary.bonus) ||
          targetAllowances !== Number(currentSalary.allowances);

        if (compChanged) {
          const today = todayIsoDate();
          if (currentSalary) {
            await employeeRepository.closeSalaryDetail(currentSalary, today, transaction);
          }
          await employeeRepository.createSalaryDetail(
            {
              employeeId: id,
              currencyCode: targetCurrency,
              basePay: targetBase.toFixed(2),
              bonus: targetBonus.toFixed(2),
              allowances: targetAllowances.toFixed(2),
              isCurrent: true,
              effectiveFrom: today,
              effectiveTo: null,
            },
            transaction
          );
        }
      }

      const hydrated = await hydrateEmployeeWithBand(
        id,
        input.orgLevelId ?? existing.orgLevelId,
        input.jobGroupId ?? existing.jobGroupId,
        transaction
      );
      return { employee: hydrated.employee ?? existing, payBand: hydrated.payBand };
    });

    return toEmployeeDto(employee, payBand, true);
  },

  async markEmployeeAsLeft(id: string): Promise<EmployeeDto> {
    const { employee, payBand } = await sequelize.transaction(async (transaction) => {
      const existing = await employeeRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Employee not found', 'EMPLOYEE_NOT_FOUND');
      }
      if (existing.status === 'LEFT') {
        throw new ConflictError(
          'Employee is already marked as left',
          'EMPLOYEE_ALREADY_LEFT'
        );
      }

      await employeeRepository.updateEmployee(
        existing,
        { status: 'LEFT', leftAt: todayIsoDate() },
        transaction,
        { auditAction: 'DELETE' }
      );

      const hydrated = await hydrateEmployeeWithBand(
        id,
        existing.orgLevelId,
        existing.jobGroupId,
        transaction
      );
      return { employee: hydrated.employee ?? existing, payBand: hydrated.payBand };
    });

    return toEmployeeDto(employee, payBand, true);
  },
};
