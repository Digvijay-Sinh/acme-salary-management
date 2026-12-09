import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import {
  buildDirectoryApiQueryString,
  buildDirectorySearchParams,
  DEFAULT_DIRECTORY_QUERY,
  parseDirectoryQueryFromSearchParams,
} from "./employee-directory-query";
import {
  employeeExcelService,
  triggerBlobDownload,
} from "./employee-excel.service";
import type {
  CreateEmployeePayload,
  Employee,
  EmployeeDirectoryQuery,
  EmployeeDirectoryResponse,
  EmployeeStatus,
  UpdateEmployeePayload,
} from "./employee.types";

export {
  buildDirectoryApiQueryString,
  buildDirectorySearchParams,
  DEFAULT_DIRECTORY_QUERY,
  employeeExcelService,
  parseDirectoryQueryFromSearchParams,
  triggerBlobDownload,
};

export type {
  BulkImportResult,
  CreateEmployeePayload,
  Employee,
  EmployeeBandCounts,
  EmployeeBandFilter,
  EmployeeDirectoryQuery,
  EmployeeDirectoryResponse,
  EmployeeDirectorySummary,
  EmployeeMastersData,
  EmployeePagination,
  EmployeeSalaryDetail,
  EmployeeSortBy,
  EmployeeSortOrder,
  EmployeeStatus,
  EmployeeStatusFilter,
  ExportEmployeesScope,
  ImportRowError,
  UpdateEmployeePayload,
} from "./employee.types";

function hasMaxDecimalPlaces(value: number, maxDecimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const factor = 10 ** maxDecimals;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-8;
}

const payFieldSchema = (label: string) =>
  z
    .number({ message: `${label} must be a number.` })
    .min(0, `${label} must be 0 or greater.`)
    .max(999999999999.99, `${label} exceeds the maximum allowed amount.`)
    .refine(
      (val) => hasMaxDecimalPlaces(val, 2),
      `${label} can have at most 2 decimal places.`
    );

export const employeeFormSchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(1, "Employee ID is required.")
    .max(50, "Employee ID must be 50 characters or fewer."),
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(150, "Full name must be 150 characters or fewer."),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Enter a valid work email address."
    ),
  jobTitle: z
    .string()
    .trim()
    .max(150, "Job title must be 150 characters or fewer."),
  departmentId: z.string().trim().min(1, "Department is required."),
  orgLevelId: z.string().trim().min(1, "Org level is required."),
  jobGroupId: z.string().trim().min(1, "Job group is required."),
  locationId: z.string().trim().min(1, "Location is required."),
  joinedAt: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Start date must be a valid YYYY-MM-DD date."
    ),
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .length(3, "Currency is required."),
  basePay: payFieldSchema("Base salary"),
  bonus: payFieldSchema("Annual bonus"),
  allowances: payFieldSchema("Allowances"),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export function toEmployeePayload(
  values: EmployeeFormValues
): CreateEmployeePayload {
  return {
    employeeCode: values.employeeCode.trim(),
    fullName: values.fullName.trim(),
    email: values.email.trim() ? values.email.trim().toLowerCase() : null,
    jobTitle: values.jobTitle.trim() ? values.jobTitle.trim() : null,
    departmentId: values.departmentId,
    orgLevelId: values.orgLevelId,
    jobGroupId: values.jobGroupId,
    locationId: values.locationId,
    joinedAt: values.joinedAt.trim() ? values.joinedAt.trim() : null,
    currencyCode: values.currencyCode.trim().toUpperCase(),
    basePay: values.basePay,
    bonus: values.bonus,
    allowances: values.allowances,
  };
}

export function computeTotalPayAndMix(
  basePay: number,
  bonus: number,
  allowances: number
): {
  totalPay: number;
  basePct: number;
  bonusPct: number;
  allowancesPct: number;
} {
  const safeBase = Number.isFinite(basePay) && basePay > 0 ? basePay : 0;
  const safeBonus = Number.isFinite(bonus) && bonus > 0 ? bonus : 0;
  const safeAllowances =
    Number.isFinite(allowances) && allowances > 0 ? allowances : 0;
  const totalPay = Number((safeBase + safeBonus + safeAllowances).toFixed(2));

  if (totalPay <= 0) {
    return { totalPay: 0, basePct: 0, bonusPct: 0, allowancesPct: 0 };
  }

  const basePct = Math.round((safeBase / totalPay) * 100);
  const bonusPct = Math.round((safeBonus / totalPay) * 100);
  const allowancesPct = Math.max(0, 100 - basePct - bonusPct);
  return { totalPay, basePct, bonusPct, allowancesPct };
}

export function computeUsdEquivalent(
  localAmount: number,
  usdExchangeRate: number
): number {
  if (
    !Number.isFinite(localAmount) ||
    !Number.isFinite(usdExchangeRate) ||
    usdExchangeRate <= 0
  ) {
    return 0;
  }
  return Math.round((localAmount / usdExchangeRate) * 100) / 100;
}

interface EmployeeResponse {
  employee: Employee;
}

export const employeesService = {
  async list(status?: EmployeeStatus): Promise<Employee[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const data = await apiFetch<EmployeeDirectoryResponse>(`/employees${qs}`, {
      method: "GET",
    });
    return data.employees;
  },

  async listDirectory(
    query: EmployeeDirectoryQuery,
    signal?: AbortSignal
  ): Promise<EmployeeDirectoryResponse> {
    const qs = buildDirectoryApiQueryString(query);
    return apiFetch<EmployeeDirectoryResponse>(`/employees${qs}`, {
      method: "GET",
      signal,
    });
  },

  async getById(id: string): Promise<Employee> {
    const data = await apiFetch<EmployeeResponse>(`/employees/${id}`, {
      method: "GET",
    });
    return data.employee;
  },

  async create(values: EmployeeFormValues): Promise<Employee> {
    const data = await apiFetch<EmployeeResponse>("/employees", {
      method: "POST",
      body: JSON.stringify(toEmployeePayload(values)),
    });
    return data.employee;
  },

  async update(id: string, values: EmployeeFormValues): Promise<Employee> {
    const payload: UpdateEmployeePayload = toEmployeePayload(values);
    const data = await apiFetch<EmployeeResponse>(`/employees/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return data.employee;
  },

  async markAsLeft(id: string): Promise<Employee> {
    const data = await apiFetch<EmployeeResponse>(`/employees/${id}`, {
      method: "DELETE",
    });
    return data.employee;
  },
};
