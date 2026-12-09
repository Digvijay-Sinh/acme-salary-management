"use client";

import * as React from "react";
import Link from "next/link";
import { BentoCard } from "@/components/shared/bento-card";
import {
  buildEmployeesBandHref,
  computeBandThirdPercentages,
  formatDashboardInteger,
  type DashboardBandThirds,
  type DashboardFilters,
} from "@/services/dashboard.service";

export interface PayInsideBandCardProps {
  bandThirds: DashboardBandThirds;
  filters: DashboardFilters;
  isLoading?: boolean;
}

interface BandSegmentConfig {
  key: "bottom" | "middle" | "top";
  id: string;
  labelId: string;
  label: string;
  pct: number;
  tooltipText: string;
  barClassName: string;
  dotClassName: string;
}

export function PayInsideBandCard({
  bandThirds,
  filters,
  isLoading = false,
}: PayInsideBandCardProps) {
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);
  const { bottomPct, middlePct, topPct } =
    computeBandThirdPercentages(bandThirds);
  const withinHref = buildEmployeesBandHref("within", filters);

  const segments: BandSegmentConfig[] = [
    {
      key: "bottom",
      id: "third-bottom",
      labelId: "third-bottom-lbl",
      label: "Bottom third",
      pct: bottomPct,
      tooltipText: `Bottom third: ${formatDashboardInteger(bandThirds.bottomCount)} people (${bottomPct}%)`,
      barClassName: "bg-orange",
      dotClassName: "bg-orange",
    },
    {
      key: "middle",
      id: "third-middle",
      labelId: "third-middle-lbl",
      label: "Middle third",
      pct: middlePct,
      tooltipText: `Middle third: ${formatDashboardInteger(bandThirds.middleCount)} people (${middlePct}%)`,
      barClassName: "bg-green",
      dotClassName: "bg-green",
    },
    {
      key: "top",
      id: "third-top",
      labelId: "third-top-lbl",
      label: "Top third",
      pct: topPct,
      tooltipText: `Top third: ${formatDashboardInteger(bandThirds.topCount)} people (${topPct}%)`,
      barClassName: "bg-purple",
      dotClassName: "bg-purple",
    },
  ];

  const activeSegment = segments.find((seg) => seg.key === hoveredKey) ?? null;

  return (
    <BentoCard
      title="Pay inside band"
      description="Share of employees in bottom, middle, and top third"
      aria-busy={isLoading}
      contentClassName="relative flex flex-col gap-unit-3"
    >
      <div className="relative">
        <div
          id="band-thirds-bar"
          className="flex h-4 w-full overflow-hidden rounded-pill bg-surface-2"
        >
          {segments.map((seg) => (
            <Link
              key={seg.key}
              id={seg.id}
              href={withinHref}
              title={seg.tooltipText}
              aria-label={seg.tooltipText}
              style={{ width: `${seg.pct}%` }}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setHoveredKey(seg.key)}
              onBlur={() => setHoveredKey(null)}
              className={`h-full cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 ${seg.barClassName}`}
            />
          ))}
        </div>

        {activeSegment && (
          <div
            role="tooltip"
            className="pointer-events-none absolute -top-unit-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-control bg-text px-unit-2.5 py-unit-1 text-2xs text-surface tabular-nums shadow-card"
          >
            {activeSegment.tooltipText}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-unit-2 tabular-nums">
        {segments.map((seg) => (
          <span
            key={seg.key}
            id={seg.labelId}
            className="inline-flex items-center gap-unit-1.5 text-2xs text-text-2"
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-pill ${seg.dotClassName}`}
            />
            <span>{`${seg.label}: ${seg.pct}%`}</span>
          </span>
        ))}
      </div>
    </BentoCard>
  );
}
