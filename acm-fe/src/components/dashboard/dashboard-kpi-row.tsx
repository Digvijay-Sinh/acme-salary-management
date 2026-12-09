import Link from "next/link";
import { BentoCard } from "@/components/shared/bento-card";
import {
  buildEmployeesBandHref,
  formatDashboardInteger,
  formatDashboardUsd,
  type DashboardFilters,
  type DashboardKpis,
} from "@/services/dashboard.service";

export interface DashboardKpiRowProps {
  kpis: DashboardKpis;
  filters: DashboardFilters;
  isLoading?: boolean;
}

interface StatKpiCardProps {
  id: string;
  value: string;
  label: string;
}

function StatKpiCard({ id, value, label }: StatKpiCardProps) {
  return (
    <BentoCard
      className="h-full"
      contentClassName="flex h-full flex-col justify-between gap-unit-2"
    >
      <p id={id} className="text-lg font-medium text-text tabular-nums">
        {value}
      </p>
      <p className="text-xs text-text-2">{label}</p>
    </BentoCard>
  );
}

export function DashboardKpiRow({
  kpis,
  filters,
  isLoading = false,
}: DashboardKpiRowProps) {
  const belowHref = buildEmployeesBandHref("below", filters);
  const aboveHref = buildEmployeesBandHref("above", filters);

  return (
    <section
      aria-label="Key compensation numbers"
      aria-busy={isLoading}
      className="grid grid-cols-1 items-stretch gap-unit-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <StatKpiCard
        id="kpi-headcount"
        value={formatDashboardInteger(kpis.totalHeadcount)}
        label="Total headcount"
      />
      <StatKpiCard
        id="kpi-total-cost"
        value={formatDashboardUsd(kpis.totalYearlyPayCostUsd)}
        label="Total yearly pay cost"
      />
      <StatKpiCard
        id="kpi-avg-pay"
        value={formatDashboardUsd(kpis.averageTotalPayUsd)}
        label="Average total pay"
      />
      <StatKpiCard
        id="kpi-median-pay"
        value={formatDashboardUsd(kpis.medianTotalPayUsd)}
        label="Typical salary"
      />

      <BentoCard
        className="h-full"
        contentClassName="flex h-full flex-col justify-between gap-unit-2"
      >
        <div className="flex items-center justify-between gap-unit-3 tabular-nums">
          <Link
            href={belowHref}
            className="group flex flex-col rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
          >
            <span
              id="kpi-below"
              className="text-lg font-medium text-orange-ink group-hover:underline dark:text-orange"
            >
              {formatDashboardInteger(kpis.belowBandCount)}
            </span>
            <span className="text-xs text-text-2">Below band</span>
          </Link>

          <Link
            href={aboveHref}
            className="group flex flex-col rounded-control text-right focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
          >
            <span
              id="kpi-above"
              className="text-lg font-medium text-purple-ink group-hover:underline dark:text-purple-soft"
            >
              {formatDashboardInteger(kpis.aboveBandCount)}
            </span>
            <span className="text-xs text-text-2">Above band</span>
          </Link>
        </div>
        <p className="text-xs text-text-2">Outside band</p>
      </BentoCard>
    </section>
  );
}
