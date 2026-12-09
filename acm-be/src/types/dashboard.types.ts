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

export interface DashboardResponse {
  kpis: DashboardKpis;
  latestChanges: DashboardLatestChangeItem[];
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
