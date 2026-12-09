"use client";

import * as React from "react";
import { BentoCard } from "@/components/shared/bento-card";
import {
  computeHistogramBars,
  type HistogramBar,
  type SalarySpreadBucket,
} from "@/services/dashboard.service";

export interface SalarySpreadCardProps {
  salarySpread: SalarySpreadBucket[];
  isEmpty: boolean;
}

export function SalarySpreadCard({
  salarySpread,
  isEmpty,
}: SalarySpreadCardProps) {
  const [hoveredBar, setHoveredBar] = React.useState<HistogramBar | null>(null);
  const bars = React.useMemo(
    () => computeHistogramBars(salarySpread),
    [salarySpread]
  );

  return (
    <BentoCard
      className="lg:col-span-7 h-full justify-between"
      title={
        <h2 className="text-base font-medium text-text">Salary spread</h2>
      }
      description="Number of employees across yearly pay ranges"
      action={
        <span className="fs-2xs text-text-2">Hover bars for exact count</span>
      }
      contentClassName="flex flex-1 flex-col justify-end"
    >
      {isEmpty ? (
        <div className="py-unit-8 text-center text-xs text-text-2">
          No data
        </div>
      ) : (
        <div className="relative flex h-44 items-end gap-unit-3 pt-unit-4">
          {hoveredBar && (
            <div
              role="tooltip"
              className="pointer-events-none absolute top-0 right-0 z-10 rounded-control bg-text px-unit-2.5 py-unit-1 text-xs text-surface tabular-nums shadow-card"
            >
              {hoveredBar.tooltipText}
            </div>
          )}

          {bars.map((bar) => (
            <div
              key={bar.key}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-unit-2"
            >
              <div className="flex w-full flex-1 items-end">
                <button
                  type="button"
                  aria-label={bar.tooltipText}
                  title={bar.tooltipText}
                  onMouseEnter={() => setHoveredBar(bar)}
                  onMouseLeave={() => setHoveredBar(null)}
                  onFocus={() => setHoveredBar(bar)}
                  onBlur={() => setHoveredBar(null)}
                  style={{ height: `${bar.heightPercent}%` }}
                  className="w-full cursor-pointer rounded-t-control bg-purple transition-colors duration-150 ease-out hover:bg-purple-action focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
                />
              </div>
              <span className="fs-2xs whitespace-nowrap text-text-2 tabular-nums">
                {bar.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </BentoCard>
  );
}
