import Link from "next/link";
import { BentoCard } from "@/components/shared/bento-card";
import {
  buildEmployeesDrillDownHref,
  formatDashboardInteger,
  formatDashboardUsd,
  type CountryPayBreakdown,
  type DashboardFilters,
  type DepartmentPayBreakdown,
  type OrgLevelPayBreakdown,
} from "@/services/dashboard.service";

export interface DashboardBreakdownRowProps {
  byCountry: CountryPayBreakdown[];
  byDepartment: DepartmentPayBreakdown[];
  byOrgLevel: OrgLevelPayBreakdown[];
  filters: DashboardFilters;
  isLoading?: boolean;
}

interface HorizontalBarItem {
  id: string;
  label: string;
  headcount: number;
  averagePayUsd: number;
  totalPayUsd: number;
  href: string;
}

interface HorizontalPayCardProps {
  title: string;
  description: string;
  items: HorizontalBarItem[];
  barColorClass: "bg-purple" | "bg-green";
}

function computeBarPercentages(
  items: ReadonlyArray<{ averagePayUsd: number }>,
  minPct: number
): number[] {
  const maxAverage =
    Math.max(...items.map((item) => item.averagePayUsd), 0) || 1;
  return items.map((item) =>
    Math.max(minPct, Math.round((item.averagePayUsd / maxAverage) * 100))
  );
}

function EmptyBreakdownState() {
  return (
    <p className="py-unit-6 text-center text-xs text-text-2">No data</p>
  );
}

function HorizontalPayCard({
  title,
  description,
  items,
  barColorClass,
}: HorizontalPayCardProps) {
  const widths = computeBarPercentages(items, 8);

  return (
    <BentoCard
      title={title}
      description={description}
      className="h-full"
      contentClassName="flex flex-1 flex-col justify-between"
    >
      {items.length === 0 ? (
        <EmptyBreakdownState />
      ) : (
        <div className="flex flex-col gap-unit-3">
          {items.map((item, idx) => {
            const widthPct = widths[idx];
            const tooltip = `${item.label} — ${formatDashboardInteger(item.headcount)} people · Total ${formatDashboardUsd(item.totalPayUsd)}`;

            return (
              <Link
                key={item.id}
                href={item.href}
                title={tooltip}
                className="group flex flex-col gap-unit-1 rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
              >
                <div className="flex items-center justify-between gap-unit-2 tabular-nums">
                  <span className="truncate text-xs text-text group-hover:underline">
                    {item.label}
                  </span>
                  <span className="shrink-0 text-xs text-text-2">
                    {formatDashboardUsd(item.averagePayUsd)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-2">
                  <div
                    className={`h-full rounded-pill ${barColorClass}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </BentoCard>
  );
}

export function DashboardBreakdownRow({
  byCountry,
  byDepartment,
  byOrgLevel,
  filters,
  isLoading = false,
}: DashboardBreakdownRowProps) {
  const countryItems: HorizontalBarItem[] = byCountry.map((item) => ({
    id: item.locationId,
    label: item.country,
    headcount: item.headcount,
    averagePayUsd: item.averagePayUsd,
    totalPayUsd: item.totalPayUsd,
    href: buildEmployeesDrillDownHref({ country: item.locationId }, filters),
  }));

  const departmentItems: HorizontalBarItem[] = byDepartment.map((item) => ({
    id: item.departmentId,
    label: item.departmentName,
    headcount: item.headcount,
    averagePayUsd: item.averagePayUsd,
    totalPayUsd: item.totalPayUsd,
    href: buildEmployeesDrillDownHref(
      { department: item.departmentId },
      filters
    ),
  }));

  const levelHeights = computeBarPercentages(byOrgLevel, 12);

  return (
    <section
      aria-label="Pay by country, department, and level"
      aria-busy={isLoading}
      className="grid grid-cols-1 items-stretch gap-unit-4 lg:grid-cols-3"
    >
      <HorizontalPayCard
        title="Pay by country"
        description="Average pay · click bar to view list"
        items={countryItems}
        barColorClass="bg-purple"
      />

      <HorizontalPayCard
        title="Pay by department"
        description="Highest to lowest average pay"
        items={departmentItems}
        barColorClass="bg-green"
      />

      <BentoCard
        title="Pay by level"
        description="Junior to senior average pay"
        className="h-full"
        contentClassName="flex flex-1 flex-col justify-end"
      >
        {byOrgLevel.length === 0 ? (
          <EmptyBreakdownState />
        ) : (
          <div className="flex h-44 items-end gap-unit-2 pt-unit-4">
            {byOrgLevel.map((item, idx) => {
              const heightPct = levelHeights[idx];
              const href = buildEmployeesDrillDownHref(
                { level: item.orgLevelId },
                filters
              );
              const tooltip = `${item.orgLevelCode} · ${item.orgLevelName} — Avg ${formatDashboardUsd(item.averagePayUsd)} · ${formatDashboardInteger(item.headcount)} people`;

              return (
                <Link
                  key={item.orgLevelId}
                  href={href}
                  title={tooltip}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-unit-2 rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
                >
                  <div
                    className="bento-transition w-full rounded-t-control bg-orange group-hover:bg-orange-soft"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="fs-2xs whitespace-nowrap text-text-2 tabular-nums">
                    {item.orgLevelCode}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </BentoCard>
    </section>
  );
}
