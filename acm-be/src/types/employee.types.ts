import { LocalPayBand, PayBandStatus, PayBandThird } from '../domain/payBandEngine';

export type EmployeeStatus = 'ACTIVE' | 'LEFT';
export type EmployeeStatusFilter = EmployeeStatus | 'ALL';
export type EmployeeBandFilter = PayBandStatus;
export type EmployeeSortBy =
  | 'name'
  | 'employeeCode'
  | 'salary'
  | 'level'
  | 'joinedAt'
  | 'createdAt';
export type EmployeeSortOrder = 'asc' | 'desc';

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
  search?: string;
  country?: string;
  department?: string;
  level?: string;
  band?: EmployeeBandFilter;
  status?: EmployeeStatusFilter;
  sortBy?: EmployeeSortBy;
  sortOrder?: EmployeeSortOrder;
  page?: number;
  pageSize?: number;
}

export interface EmployeePaginationDto {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface EmployeeBandCountsDto {
  all: number;
  within: number;
  below: number;
  above: number;
}

export interface EmployeeSummaryDto {
  activeCount: number;
  leftCount: number;
  bandCounts: EmployeeBandCountsDto;
}

export interface ListEmployeesResult {
  employees: EmployeeDto[];
  pagination: EmployeePaginationDto;
  summary: EmployeeSummaryDto;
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

export type ExportEmployeesScope = 'all' | 'filtered';

export interface ExportEmployeesQuery extends ListEmployeesQuery {
  scope?: ExportEmployeesScope;
}

export interface ImportRowError {
  rowNumber: number;
  field: string;
  reason: string;
}

export interface BulkImportResult {
  importedCount: number;
}
