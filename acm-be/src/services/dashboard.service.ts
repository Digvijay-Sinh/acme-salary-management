import { dashboardRepository } from '../repositories/dashboard.repository';
import {
  DashboardLatestChangeItem,
  DashboardQuery,
  DashboardResponse,
} from '../types/dashboard.types';
import { auditTrailService, formatAuditEventSummary } from './auditTrail.service';

const MAX_LATEST_CHANGES = 5;

function normalizeFilter(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const dashboardService = {
  async getDashboard(query: DashboardQuery): Promise<DashboardResponse> {
    const filters: DashboardQuery = {
      country: normalizeFilter(query.country),
      department: normalizeFilter(query.department),
      orgLevel: normalizeFilter(query.orgLevel),
    };

    const [row, latestAuditRows] = await Promise.all([
      dashboardRepository.getKpis(filters),
      dashboardRepository.getLatestChanges(filters),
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
    };
  },
};
