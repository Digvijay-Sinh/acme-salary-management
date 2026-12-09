export interface DashboardQuery {
  country?: string;
  department?: string;
  orgLevel?: string;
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

export interface DashboardResponse {
  kpis: DashboardKpis;
  bandThirds: DashboardBandThirds;
  recentSalaryChanges: DashboardRecentSalaryChanges;
}

export interface RawDashboardKpiRow {
  totalHeadcount: number | string;
  salariedHeadcount: number | string;
  totalYearlyPayCostUsd: number | string;
  averageTotalPayUsd: number | string;
  medianTotalPayUsd: number | string;
  belowBandCount: number | string;
  aboveBandCount: number | string;
  withinBandCount: number | string;
  bottomCount: number | string;
  middleCount: number | string;
  topCount: number | string;
}

export interface RawRecentSalaryChangesRow {
  changeCount: number | string;
  netCostDeltaUsd: number | string;
}
