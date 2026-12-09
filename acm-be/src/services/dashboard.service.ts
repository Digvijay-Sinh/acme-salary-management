import { dashboardRepository } from '../repositories/dashboard.repository';
import { DashboardQuery, DashboardResponse } from '../types/dashboard.types';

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

export const dashboardService = {
  async getDashboard(query: DashboardQuery): Promise<DashboardResponse> {
    const filters: DashboardQuery = {
      country: normalizeFilter(query.country),
      department: normalizeFilter(query.department),
      orgLevel: normalizeFilter(query.orgLevel),
    };

    const [row, countryRows, departmentRows, orgLevelRows] = await Promise.all([
      dashboardRepository.getKpis(filters),
      dashboardRepository.getPayByCountry(filters),
      dashboardRepository.getPayByDepartment(filters),
      dashboardRepository.getPayByOrgLevel(filters),
    ]);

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
