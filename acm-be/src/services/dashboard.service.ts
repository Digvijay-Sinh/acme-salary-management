import { dashboardRepository } from '../repositories/dashboard.repository';
import { DashboardQuery, DashboardResponse } from '../types/dashboard.types';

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

    const row = await dashboardRepository.getKpis(filters);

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
    };
  },
};
