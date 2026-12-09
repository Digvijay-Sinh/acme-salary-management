import type {
  LocalPayBand,
  PayBandStatus,
  PayBandThird,
} from "@/services/pay-band-engine";
import type { Currency } from "@/services/currencies.service";
import type { Department } from "@/services/departments.service";
import type { JobGroup } from "@/services/job-groups.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";
import type { PayBand } from "@/services/pay-bands.service";

export type EmployeeStatus = "ACTIVE" | "LEFT";
export type EmployeeStatusFilter = "active" | "left" | "all";
export type EmployeeBandFilter = "below" | "within" | "above";
export type EmployeeSortBy =
  | "name"
  | "employeeCode"
  | "salary"
  | "level"
  | "joinedAt"
  | "createdAt";
export type EmployeeSortOrder = "asc" | "desc";

export interface EmployeeDirectoryQuery {
  search: string;
  country: string;
  department: string;
  level: string;
  status: EmployeeStatusFilter;
  band: EmployeeBandFilter | "";
  sortBy: EmployeeSortBy;
  sortOrder: EmployeeSortOrder;
  page: number;
  pageSize: 25 | 50 | 100;
}

export interface EmployeePagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface EmployeeBandCounts {
  all: number;
  within: number;
  below: number;
  above: number;
}

export interface EmployeeDirectorySummary {
  activeCount: number;
  leftCount: number;
  bandCounts: EmployeeBandCounts;
}

export interface EmployeeDirectoryResponse {
  employees: Employee[];
  pagination: EmployeePagination;
  summary: EmployeeDirectorySummary;
}

export interface EmployeeCurrencySummary {
  code: string;
  name: string;
  symbol: string;
  usdExchangeRate: number;
}

export interface EmployeeSalaryDetail {
  id: string;
  currencyCode: string;
  currency?: EmployeeCurrencySummary | null;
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

export interface Employee {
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
    currency: EmployeeCurrencySummary | null;
  };
  currentSalary: EmployeeSalaryDetail | null;
  localPayBand: LocalPayBand | null;
  bandStatus: PayBandStatus | null;
  bandThird: PayBandThird | null;
  salaryHistory?: EmployeeSalaryDetail[];
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeMastersData {
  departments: Department[];
  orgLevels: OrgLevel[];
  jobGroups: JobGroup[];
  locations: Location[];
  currencies: Currency[];
  payBands: PayBand[];
}

export interface CreateEmployeePayload {
  employeeCode: string;
  fullName: string;
  email: string | null;
  jobTitle: string | null;
  departmentId: string;
  orgLevelId: string;
  jobGroupId: string;
  locationId: string;
  joinedAt: string | null;
  currencyCode: string;
  basePay: number;
  bonus: number;
  allowances: number;
}

export type UpdateEmployeePayload = Partial<CreateEmployeePayload>;

export interface ImportRowError {
  rowNumber: number;
  field: string;
  reason: string;
}

export interface BulkImportResult {
  importedCount: number;
}

export type ExportEmployeesScope = "all" | "filtered";
