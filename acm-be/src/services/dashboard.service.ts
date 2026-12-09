import { dashboardRepository } from '../repositories/dashboard.repository';
import {
  DashboardLatestChangeItem,
  DashboardQuery,
  DashboardResponse,
  RawDashboardKpiRow,
  SalarySpreadBucket,
  SalarySpreadBucketKey,
} from '../types/dashboard.types';
import { auditTrailService, formatAuditEventSummary } from './auditTrail.service';

const MAX_LATEST_CHANGES = 5;

const SALARY_SPREAD_BUCKET_DEFS: ReadonlyArray<{
  key: SalarySpreadBucketKey;
  label: string;
  minUsd: number;
  maxUsd: number | null;
  field: keyof Pick<
    RawDashboardKpiRow,
    | 'spreadUnder40k'
    | 'spread40kTo65k'
    | 'spread65kTo90k'
    | 'spread90kTo120k'
    | 'spread120kTo160k'
    | 'spread160kPlus'
  >;
}> = [
  { key: 'under_40k', label: '<$40k', minUsd: 0, maxUsd: 39999.99, field: 'spreadUnder40k' },
  { key: '40k_65k', label: '$40–65k', minUsd: 40000, maxUsd: 64999.99, field: 'spread40kTo65k' },
  { key: '65k_90k', label: '$65–90k', minUsd: 65000, maxUsd: 89999.99, field: 'spread65kTo90k' },
  { key: '90k_120k', label: '$90–120k', minUsd: 90000, maxUsd: 119999.99, field: 'spread90kTo120k' },
  { key: '120k_160k', label: '$120–160k', minUsd: 120000, maxUsd: 159999.99, field: 'spread120kTo160k' },
  { key: '160k_plus', label: '$160k+', minUsd: 160000, maxUsd: null, field: 'spread160kPlus' },
];

function normalizeFilter(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function toPayBreakdownMetrics(row: {
  headcount: number | string;
  averagePayUsd: number | string;
  totalPayUsd: number | string;
}): {
  headcount: number;
  averagePayUsd: number;
  totalPayUsd: number;
} {
  return {
    headcount: Number(row.headcount ?? 0),
    averagePayUsd: Number(row.averagePayUsd ?? 0),
    totalPayUsd: Number(row.totalPayUsd ?? 0),
  };
}

function mapSalarySpread(row: RawDashboardKpiRow): SalarySpreadBucket[] {
  return SALARY_SPREAD_BUCKET_DEFS.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    minUsd: bucket.minUsd,
    maxUsd: bucket.maxUsd,
    count: Number(row[bucket.field] ?? 0),
  }));
}

export const dashboardService = {
  async getDashboard(query: DashboardQuery): Promise<DashboardResponse> {
    const filters: DashboardQuery = {
      country: normalizeFilter(query.country),
      department: normalizeFilter(query.department),
      orgLevel: normalizeFilter(query.orgLevel),
    };

    const [row, latestAuditRows, recentChangesRow, countryRows, departmentRows, orgLevelRows] =
      await Promise.all([
        dashboardRepository.getKpis(filters),
        dashboardRepository.getLatestChanges(filters),
        dashboardRepository.getRecentSalaryChanges(filters),
        dashboardRepository.getPayByCountry(filters),
        dashboardRepository.getPayByDepartment(filters),
        dashboardRepository.getPayByOrgLevel(filters),
      ]);

    const formattedAuditItems = await auditTrailService.formatRawAuditRows(latestAuditRows);
    const latestChanges: DashboardLatestChangeItem[] = formattedAuditItems
      .slice(0, MAX_LATEST_CHANGES)
      .map((item) => ({
        auditId: item.auditId,
        entityId: item.entityId,
        entityName: item.entityName,
        action: item.action,
        summary: formatAuditEventSummary(item),
        changedAt: item.changedAt,
        changedByName: item.actorName,
      }));

    return {
      kpis: {
        totalHeadcount: Number(row.totalHeadcount ?? 0),
        salariedHeadcount: Number(row.salariedHeadcount ?? 0),
        totalYearlyPayCostUsd: Number(row.totalYearlyPayCostUsd ?? 0),
        averageTotalPayUsd: Number(row.averageTotalPayUsd ?? 0),
        medianTotalPayUsd: Number(row.medianTotalPayUsd ?? 0),
        belowBandCount: Number(row.belowBandCount ?? 0),
        aboveBandCount: Number(row.aboveBandCount ?? 0),
        withinBandCount: Number(row.withinBandCount ?? 0),
      },
      latestChanges,
      bandThirds: {
        bottomCount: Number(row.bottomCount ?? 0),
        middleCount: Number(row.middleCount ?? 0),
        topCount: Number(row.topCount ?? 0),
        totalWithinCount: Number(row.withinBandCount ?? 0),
      },
      recentSalaryChanges: {
        changeCount: Number(recentChangesRow.changeCount ?? 0),
        netCostDeltaUsd: Number(recentChangesRow.netCostDeltaUsd ?? 0),
        windowDays: 30,
      },
      payMix: {
        basePayUsd: Number(row.basePayUsd ?? 0),
        bonusUsd: Number(row.bonusUsd ?? 0),
        allowancesUsd: Number(row.allowancesUsd ?? 0),
        totalPayUsd: Number(row.totalPayUsd ?? 0),
      },
      salarySpread: mapSalarySpread(row),
      byCountry: countryRows.map((item) => ({
        locationId: item.locationId,
        country: item.country,
        ...toPayBreakdownMetrics(item),
      })),
      byDepartment: departmentRows.map((item) => ({
        departmentId: item.departmentId,
        departmentCode: item.departmentCode,
        departmentName: item.departmentName,
        ...toPayBreakdownMetrics(item),
      })),
      byOrgLevel: orgLevelRows.map((item) => ({
        orgLevelId: item.orgLevelId,
        orgLevelCode: item.orgLevelCode,
        orgLevelName: item.orgLevelName,
        rankOrder: Number(item.rankOrder ?? 0),
        ...toPayBreakdownMetrics(item),
      })),
    };
  },
};
