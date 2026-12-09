import { BentoCard } from "@/components/shared/bento-card";
import {
  formatDashboardInteger,
  formatSignedDashboardUsd,
  roundDashboardDeltaUsd,
  type DashboardRecentSalaryChanges,
} from "@/services/dashboard.service";

export interface RecentSalaryChangesCardProps {
  recentSalaryChanges: DashboardRecentSalaryChanges;
  isLoading?: boolean;
}

export function RecentSalaryChangesCard({
  recentSalaryChanges,
  isLoading = false,
}: RecentSalaryChangesCardProps) {
  const { changeCount, netCostDeltaUsd, windowDays } = recentSalaryChanges;
  const roundedDelta = roundDashboardDeltaUsd(netCostDeltaUsd);

  let deltaColorClass = "text-text";
  if (roundedDelta > 0) {
    deltaColorClass = "text-green-ink dark:text-green";
  } else if (roundedDelta < 0) {
    deltaColorClass = "text-orange-ink dark:text-orange";
  }

  return (
    <BentoCard
      className="flex-1"
      aria-busy={isLoading}
      contentClassName="flex h-full flex-col justify-between gap-unit-2"
    >
      <p className="text-xs text-text-2">
        {`Recent salary changes (last ${windowDays} days)`}
      </p>
      <p
        id="kpi-recent-cost"
        className={`text-lg font-medium tabular-nums ${deltaColorClass}`}
      >
        {formatSignedDashboardUsd(netCostDeltaUsd)}
      </p>
      <p id="kpi-recent-count" className="text-xs text-text-2 tabular-nums">
        {`${formatDashboardInteger(changeCount)} changes in last ${windowDays} days`}
      </p>
    </BentoCard>
  );
}
