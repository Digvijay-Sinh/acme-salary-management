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

export interface DashboardResponse {
  kpis: DashboardKpis;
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
