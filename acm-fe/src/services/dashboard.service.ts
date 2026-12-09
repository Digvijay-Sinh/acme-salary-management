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

export type DashboardLatestChangeAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "IMPORT"
  | "SALARY_CHANGE";

export interface DashboardLatestChangeItem {
  auditId: string;
  entityId: string;
  entityName: string;
  action: DashboardLatestChangeAction;
  summary: string;
  changedAt: string;
  changedByName: string;
}

export interface DashboardData {
  kpis: DashboardKpis;
  latestChanges: DashboardLatestChangeItem[];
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
  latestChanges: [],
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

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const monthDayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const monthDayYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDashboardChangeTimestamp(
  isoString: string,
  now: Date = new Date()
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
  const dayDiff = Math.round((startOfToday - startOfTarget) / 86_400_000);

  if (dayDiff === 0) {
    return `Today, ${timeFormatter.format(date)}`;
  }
  if (dayDiff === 1) {
    return "Yesterday";
  }
  if (date.getFullYear() === now.getFullYear()) {
    return monthDayFormatter.format(date);
  }
  return monthDayYearFormatter.format(date);
}
