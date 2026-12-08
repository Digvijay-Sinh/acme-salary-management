import {
  classifyBasePay,
  computeLocalPayBand,
  LocalPayBand,
  PayBandStatus,
  PayBandThird,
} from '../domain/payBandEngine';
import { Employee } from '../models/Employee';
import { EmployeeSalaryDetail } from '../models/EmployeeSalaryDetail';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { EmployeeDto, EmployeeSalaryDetailDto } from '../types/employee.types';
import { toIsoString } from '../utils/date';

export function toSalaryDetailDto(
  detail: EmployeeSalaryDetail
): EmployeeSalaryDetailDto {
  const basePay = Number(detail.basePay);
  const bonus = Number(detail.bonus ?? 0);
  const allowances = Number(detail.allowances ?? 0);
  const totalPay =
    detail.totalPay !== null && detail.totalPay !== undefined
      ? Number(detail.totalPay)
      : Number((basePay + bonus + allowances).toFixed(2));

  return {
    id: detail.id,
    currencyCode: detail.currencyCode,
    currency: detail.currency
      ? {
          code: detail.currency.code,
          name: detail.currency.name,
          symbol: detail.currency.symbol,
          usdExchangeRate: Number(detail.currency.usdExchangeRate),
        }
      : null,
    basePay,
    bonus,
    allowances,
    totalPay,
    isCurrent: detail.isCurrent,
    effectiveFrom: detail.effectiveFrom,
    effectiveTo: detail.effectiveTo ?? null,
    createdAt: toIsoString(detail.createdAt),
    updatedAt: toIsoString(detail.updatedAt),
  };
}

function evaluatePayBand(
  payBand: OrgLevelPayBand | null | undefined,
  employee: Employee,
  currentSalary: EmployeeSalaryDetailDto | null
): {
  localPayBand: LocalPayBand | null;
  bandStatus: PayBandStatus | null;
  bandThird: PayBandThird | null;
} {
  const currency = currentSalary?.currency ?? employee.location?.currency;
  if (!payBand || !employee.location || !currency || !currentSalary) {
    return { localPayBand: null, bandStatus: null, bandThird: null };
  }

  const localPayBand = computeLocalPayBand(
    {
      minBasePayUsd: payBand.minBasePayUsd,
      midBasePayUsd: payBand.midBasePayUsd,
      maxBasePayUsd: payBand.maxBasePayUsd,
    },
    {
      payMultiplier: employee.location.payMultiplier,
      usdExchangeRate: currency.usdExchangeRate,
    }
  );

  const classification = classifyBasePay(currentSalary.basePay, localPayBand);
  return {
    localPayBand,
    bandStatus: classification.status,
    bandThird: classification.bandThird,
  };
}

export function toEmployeeDto(
  employee: Employee,
  payBand: OrgLevelPayBand | null | undefined,
  includeHistory = false
): EmployeeDto {
  const salaryDetails = employee.salaryDetails ?? [];
  const currentRecord =
    salaryDetails.find((detail) => detail.isCurrent) ?? salaryDetails[0] ?? null;
  const currentSalary = currentRecord ? toSalaryDetailDto(currentRecord) : null;
  const { localPayBand, bandStatus, bandThird } = evaluatePayBand(
    payBand,
    employee,
    currentSalary
  );

  const dto: EmployeeDto = {
    id: employee.id,
    employeeCode: employee.employeeCode,
    fullName: employee.fullName,
    email: employee.email ?? null,
    jobTitle: employee.jobTitle ?? null,
    departmentId: employee.departmentId,
    orgLevelId: employee.orgLevelId,
    jobGroupId: employee.jobGroupId,
    locationId: employee.locationId,
    status: employee.status,
    joinedAt: employee.joinedAt ?? null,
    leftAt: employee.leftAt ?? null,
    department: employee.department
      ? {
          id: employee.department.id,
          code: employee.department.code,
          name: employee.department.name,
        }
      : { id: employee.departmentId, code: '', name: '' },
    orgLevel: employee.orgLevel
      ? {
          id: employee.orgLevel.id,
          code: employee.orgLevel.code,
          name: employee.orgLevel.name,
          rankOrder: employee.orgLevel.rankOrder,
        }
      : { id: employee.orgLevelId, code: '', name: '', rankOrder: 0 },
    jobGroup: employee.jobGroup
      ? {
          id: employee.jobGroup.id,
          code: employee.jobGroup.code,
          name: employee.jobGroup.name,
        }
      : { id: employee.jobGroupId, code: '', name: '' },
    location: employee.location
      ? {
          id: employee.location.id,
          country: employee.location.country,
          payMultiplier: Number(employee.location.payMultiplier),
          currencyCode: employee.location.currencyCode,
          currency: employee.location.currency
            ? {
                code: employee.location.currency.code,
                name: employee.location.currency.name,
                symbol: employee.location.currency.symbol,
                usdExchangeRate: Number(
                  employee.location.currency.usdExchangeRate
                ),
              }
            : null,
        }
      : {
          id: employee.locationId,
          country: '',
          payMultiplier: 1,
          currencyCode: '',
          currency: null,
        },
    currentSalary,
    localPayBand,
    bandStatus,
    bandThird,
    createdAt: toIsoString(employee.createdAt),
    updatedAt: toIsoString(employee.updatedAt),
  };

  if (includeHistory) {
    dto.salaryHistory = salaryDetails.map(toSalaryDetailDto);
  }

  return dto;
}
