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

export interface DashboardBandThirds {
  bottomCount: number;
  middleCount: number;
  topCount: number;
  totalWithinCount: number;
}

export interface DashboardRecentSalaryChanges {
  changeCount: number;
  netCostDeltaUsd: number;
  windowDays: number;
}

export interface DashboardData {
  kpis: DashboardKpis;
  bandThirds: DashboardBandThirds;
  recentSalaryChanges: DashboardRecentSalaryChanges;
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
  bandThirds: {
    bottomCount: 0,
    middleCount: 0,
    topCount: 0,
    totalWithinCount: 0,
  },
  recentSalaryChanges: {
    changeCount: 0,
    netCostDeltaUsd: 0,
    windowDays: 30,
  },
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
  band: "below" | "within" | "above",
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

export function roundDashboardDeltaUsd(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

export function formatSignedDashboardUsd(value: number): string {
  const rounded = roundDashboardDeltaUsd(value);
  if (rounded === 0) {
    return "$0";
  }
  const formatted = usdFormatter.format(Math.abs(rounded));
  return rounded > 0 ? `+${formatted}` : `-${formatted}`;
}

export interface BandThirdPercentages {
  bottomPct: number;
  middlePct: number;
  topPct: number;
}

export function computeBandThirdPercentages(
  bandThirds: DashboardBandThirds
): BandThirdPercentages {
  const { bottomCount, middleCount, topCount, totalWithinCount } = bandThirds;
  if (!Number.isFinite(totalWithinCount) || totalWithinCount <= 0) {
    return { bottomPct: 0, middlePct: 0, topPct: 0 };
  }

  const bottomPct = Math.min(
    100,
    Math.max(0, Math.round((bottomCount / totalWithinCount) * 100))
  );

  if (topCount <= 0) {
    const middlePct = middleCount > 0 ? Math.max(0, 100 - bottomPct) : 0;
    return { bottomPct, middlePct, topPct: 0 };
  }

  const middlePct = Math.min(
    Math.max(0, 100 - bottomPct),
    Math.max(0, Math.round((middleCount / totalWithinCount) * 100))
  );
  const topPct = Math.max(0, 100 - bottomPct - middlePct);

  return { bottomPct, middlePct, topPct };
}
