import { AuditFilterAction } from './auditTrail.types';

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

export interface DashboardLatestChangeItem {
  auditId: string;
  entityId: string;
  entityName: string;
  action: AuditFilterAction;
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
  | 'under_40k'
  | '40k_65k'
  | '65k_90k'
  | '90k_120k'
  | '120k_160k'
  | '160k_plus';

export interface SalarySpreadBucket {
  key: SalarySpreadBucketKey;
  label: string;
  minUsd: number;
  maxUsd: number | null;
  count: number;
}

export interface DashboardResponse {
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
  basePayUsd: number | string;
  bonusUsd: number | string;
  allowancesUsd: number | string;
  totalPayUsd: number | string;
  spreadUnder40k: number | string;
  spread40kTo65k: number | string;
  spread65kTo90k: number | string;
  spread90kTo120k: number | string;
  spread120kTo160k: number | string;
  spread160kPlus: number | string;
}

export interface RawRecentSalaryChangesRow {
  changeCount: number | string;
  netCostDeltaUsd: number | string;
}

export interface RawCountryPayRow {
  locationId: string;
  country: string;
  headcount: number | string;
  averagePayUsd: number | string;
  totalPayUsd: number | string;
}

export interface RawDepartmentPayRow {
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  headcount: number | string;
  averagePayUsd: number | string;
  totalPayUsd: number | string;
}

export interface RawOrgLevelPayRow {
  orgLevelId: string;
  orgLevelCode: string;
  orgLevelName: string;
  rankOrder: number | string;
  headcount: number | string;
  averagePayUsd: number | string;
  totalPayUsd: number | string;
}

export interface RawDashboardAggregatedMetrics {
  kpis: RawDashboardKpiRow;
  byCountry: RawCountryPayRow[];
  byDepartment: RawDepartmentPayRow[];
  byOrgLevel: RawOrgLevelPayRow[];
}
