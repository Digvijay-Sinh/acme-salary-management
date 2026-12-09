import { apiFetch } from "@/lib/api-client";

export interface DashboardFilters {
  country: string;
  department: string;
  orgLevel: string;
}

export interface DashboardKpis {
  totalHeadcount: number;
  salariedHeadcount: number;
  totalYearlyPayCostUsd: number;
  averageTotalPayUsd: number;
  medianTotalPayUsd: number;
  belowBandCount: number;
  aboveBandCount: number;
  withinBandCount: number;
}

export interface CountryPayBreakdown {
  locationId: string;
  country: string;
  headcount: number;
  averagePayUsd: number;
  totalPayUsd: number;
}

export interface DepartmentPayBreakdown {
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  headcount: number;
  averagePayUsd: number;
  totalPayUsd: number;
}

export interface OrgLevelPayBreakdown {
  orgLevelId: string;
  orgLevelCode: string;
  orgLevelName: string;
  rankOrder: number;
  headcount: number;
  averagePayUsd: number;
  totalPayUsd: number;
}

export interface DashboardData {
  kpis: DashboardKpis;
  byCountry: CountryPayBreakdown[];
  byDepartment: DepartmentPayBreakdown[];
  byOrgLevel: OrgLevelPayBreakdown[];
}

export const EMPTY_DASHBOARD_FILTERS: DashboardFilters = {
  country: "",
  department: "",
  orgLevel: "",
};

export const EMPTY_DASHBOARD_DATA: DashboardData = {
  kpis: {
    totalHeadcount: 0,
    salariedHeadcount: 0,
    totalYearlyPayCostUsd: 0,
    averageTotalPayUsd: 0,
    medianTotalPayUsd: 0,
    belowBandCount: 0,
    aboveBandCount: 0,
    withinBandCount: 0,
  },
  byCountry: [],
  byDepartment: [],
  byOrgLevel: [],
};

function appendFilterParams(
  params: URLSearchParams,
  filters: Partial<DashboardFilters>,
  orgLevelParamKey: "orgLevel" | "level"
): void {
  if (filters.country?.trim()) {
    params.set("country", filters.country.trim());
  }
  if (filters.department?.trim()) {
    params.set("department", filters.department.trim());
  }
  if (filters.orgLevel?.trim()) {
    params.set(orgLevelParamKey, filters.orgLevel.trim());
  }
}

export function buildDashboardQueryString(
  filters: Partial<DashboardFilters>
): string {
  const params = new URLSearchParams();
  appendFilterParams(params, filters, "orgLevel");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function buildEmployeesBandHref(
  band: "below" | "above",
  filters: DashboardFilters
): string {
  const params = new URLSearchParams();
  params.set("band", band);
  appendFilterParams(params, filters, "level");
  return `/employees?${params.toString()}`;
}

export type EmployeesDrillDownDimension =
  | { country: string }
  | { department: string }
  | { level: string };

export function buildEmployeesDrillDownHref(
  dimension: EmployeesDrillDownDimension,
  filters: DashboardFilters
): string {
  const params = new URLSearchParams();
  appendFilterParams(params, filters, "level");

  if ("country" in dimension && dimension.country.trim()) {
    params.set("country", dimension.country.trim());
  } else if ("department" in dimension && dimension.department.trim()) {
    params.set("department", dimension.department.trim());
  } else if ("level" in dimension && dimension.level.trim()) {
    params.set("level", dimension.level.trim());
  }

  return `/employees?${params.toString()}`;
}

export async function fetchDashboardData(
  filters: Partial<DashboardFilters>,
  signal?: AbortSignal
): Promise<DashboardData> {
  const qs = buildDashboardQueryString(filters);
  return apiFetch<DashboardData>(`/dashboard${qs}`, { signal });
}

const integerFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatDashboardInteger(value: number): string {
  return integerFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatDashboardUsd(value: number): string {
  return usdFormatter.format(Number.isFinite(value) ? value : 0);
}
