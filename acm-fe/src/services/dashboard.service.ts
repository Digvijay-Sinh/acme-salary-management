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

export interface DashboardPayMix {
  basePayUsd: number;
  bonusUsd: number;
  allowancesUsd: number;
  totalPayUsd: number;
}

export type SalarySpreadBucketKey =
  | "under_40k"
  | "40k_65k"
  | "65k_90k"
  | "90k_120k"
  | "120k_160k"
  | "160k_plus";

export interface SalarySpreadBucket {
  key: SalarySpreadBucketKey;
  label: string;
  minUsd: number;
  maxUsd: number | null;
  count: number;
}

export interface DashboardData {
  kpis: DashboardKpis;
  latestChanges: DashboardLatestChangeItem[];
  bandThirds: DashboardBandThirds;
  recentSalaryChanges: DashboardRecentSalaryChanges;
  payMix: DashboardPayMix;
  salarySpread: SalarySpreadBucket[];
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
  latestChanges: [],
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
  payMix: {
    basePayUsd: 0,
    bonusUsd: 0,
    allowancesUsd: 0,
    totalPayUsd: 0,
  },
  salarySpread: [
    { key: "under_40k", label: "<$40k", minUsd: 0, maxUsd: 39999.99, count: 0 },
    { key: "40k_65k", label: "$40–65k", minUsd: 40000, maxUsd: 64999.99, count: 0 },
    { key: "65k_90k", label: "$65–90k", minUsd: 65000, maxUsd: 89999.99, count: 0 },
    { key: "90k_120k", label: "$90–120k", minUsd: 90000, maxUsd: 119999.99, count: 0 },
    { key: "120k_160k", label: "$120–160k", minUsd: 120000, maxUsd: 159999.99, count: 0 },
    { key: "160k_plus", label: "$160k+", minUsd: 160000, maxUsd: null, count: 0 },
  ],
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
  band: "below" | "within" | "above",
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

const compactUsdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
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

export function formatCompactUsd(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  if (Math.abs(safeValue) < 1000) {
    return usdFormatter.format(safeValue);
  }
  return compactUsdFormatter.format(safeValue);
}

export const DONUT_RADIUS = 46;
export const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export type PayMixSliceKey = "base" | "bonus" | "allowances";

export interface PayMixSlice {
  key: PayMixSliceKey;
  label: string;
  amountUsd: number;
  percentage: number;
  dashLength: number;
  dashOffset: number;
  tooltipText: string;
}

const PAY_MIX_SLICE_DEFS: ReadonlyArray<{
  key: PayMixSliceKey;
  label: string;
  field: keyof Pick<
    DashboardPayMix,
    "basePayUsd" | "bonusUsd" | "allowancesUsd"
  >;
}> = [
  { key: "base", label: "Base salary", field: "basePayUsd" },
  { key: "bonus", label: "Bonus", field: "bonusUsd" },
  { key: "allowances", label: "Allowances", field: "allowancesUsd" },
];

export function computePayMixSlices(payMix: DashboardPayMix): PayMixSlice[] {
  const total =
    payMix.totalPayUsd > 0
      ? payMix.totalPayUsd
      : payMix.basePayUsd + payMix.bonusUsd + payMix.allowancesUsd;

  let cumulativeOffset = 0;

  return PAY_MIX_SLICE_DEFS.map((def) => {
    const amountUsd = Math.max(0, payMix[def.field]);
    const ratio = total > 0 ? amountUsd / total : 0;
    const percentage = total > 0 ? Math.round(ratio * 100) : 0;
    const dashLength = ratio * DONUT_CIRCUMFERENCE;
    const dashOffset = cumulativeOffset === 0 ? 0 : -cumulativeOffset;
    cumulativeOffset += dashLength;

    return {
      key: def.key,
      label: def.label,
      amountUsd,
      percentage,
      dashLength,
      dashOffset,
      tooltipText: `${def.label}: ${formatDashboardUsd(amountUsd)} (${percentage}%)`,
    };
  });
}

export interface HistogramBar {
  key: SalarySpreadBucketKey;
  label: string;
  count: number;
  heightPercent: number;
  tooltipText: string;
}

export function computeHistogramBars(
  buckets: SalarySpreadBucket[]
): HistogramBar[] {
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 0);

  return buckets.map((bucket) => {
    const count = Math.max(0, bucket.count);
    const heightPercent =
      count === 0 || maxCount === 0
        ? 4
        : Math.max(10, Math.round((count / maxCount) * 100));

    return {
      key: bucket.key,
      label: bucket.label,
      count,
      heightPercent,
      tooltipText: `${bucket.label}: ${formatDashboardInteger(count)} employees`,
    };
  });
}
