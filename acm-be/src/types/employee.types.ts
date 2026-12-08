import { LocalPayBand, PayBandStatus, PayBandThird } from '../domain/payBandEngine';

export type EmployeeStatus = 'ACTIVE' | 'LEFT';

export interface CreateEmployeeInput {
  employeeCode: string;
  fullName: string;
  email?: string | null;
  jobTitle?: string | null;
  departmentId: string;
  orgLevelId: string;
  jobGroupId: string;
  locationId: string;
  joinedAt?: string | null;
  currencyCode: string;
  basePay: number;
  bonus?: number;
  allowances?: number;
}

export interface UpdateEmployeeInput {
  employeeCode?: string;
  fullName?: string;
  email?: string | null;
  jobTitle?: string | null;
  departmentId?: string;
  orgLevelId?: string;
  jobGroupId?: string;
  locationId?: string;
  joinedAt?: string | null;
  currencyCode?: string;
  basePay?: number;
  bonus?: number;
  allowances?: number;
}

export interface ListEmployeesQuery {
  status?: EmployeeStatus;
  limit?: number;
  offset?: number;
}

export interface EmployeeSalaryDetailDto {
  id: string;
  currencyCode: string;
  currency: {
    code: string;
    name: string;
    symbol: string;
    usdExchangeRate: number;
  } | null;
  basePay: number;
  bonus: number;
  allowances: number;
  totalPay: number;
  isCurrent: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeDto {
  id: string;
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
  leftAt: string | null;
  department: {
    id: string;
    code: string;
    name: string;
  };
  orgLevel: {
    id: string;
    code: string;
    name: string;
    rankOrder: number;
  };
  jobGroup: {
    id: string;
    code: string;
    name: string;
  };
  location: {
    id: string;
    country: string;
    payMultiplier: number;
    currencyCode: string;
    currency: {
      code: string;
      name: string;
      symbol: string;
      usdExchangeRate: number;
    } | null;
  };
  currentSalary: EmployeeSalaryDetailDto | null;
  localPayBand: LocalPayBand | null;
  bandStatus: PayBandStatus | null;
  bandThird: PayBandThird | null;
  salaryHistory?: EmployeeSalaryDetailDto[];
  createdAt: string;
  updatedAt: string;
}
