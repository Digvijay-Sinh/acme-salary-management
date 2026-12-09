"use client";

import * as React from "react";
import { BentoCard } from "@/components/shared/bento-card";
import {
  computePayMixSlices,
  DONUT_CIRCUMFERENCE,
  DONUT_RADIUS,
  formatCompactUsd,
  formatDashboardUsd,
  type DashboardPayMix,
  type PayMixSlice,
  type PayMixSliceKey,
} from "@/services/dashboard.service";

export interface PayMixCardProps {
  payMix: DashboardPayMix;
  isEmpty: boolean;
}

const SLICE_STROKE_CLASS: Record<PayMixSliceKey, string> = {
  base: "stroke-purple hover:stroke-purple-action",
  bonus: "stroke-green hover:stroke-green-ink",
  allowances: "stroke-yellow hover:stroke-orange-soft",
};

const SLICE_DOT_CLASS: Record<PayMixSliceKey, string> = {
  base: "bg-purple",
  bonus: "bg-green",
  allowances: "bg-yellow",
};

export function PayMixCard({ payMix, isEmpty }: PayMixCardProps) {
  const [hoveredSlice, setHoveredSlice] = React.useState<PayMixSlice | null>(
    null
  );
  const slices = React.useMemo(() => computePayMixSlices(payMix), [payMix]);

  return (
    <BentoCard
      className="lg:col-span-5 h-full justify-between"
      title={<h2 className="text-base font-medium text-text">Pay mix</h2>}
      description="Share of total yearly cost"
      contentClassName="flex flex-1 flex-col justify-center"
    >
      {isEmpty ? (
        <div className="py-unit-8 text-center text-xs text-text-2">
          No data
        </div>
      ) : (
        <div className="relative flex flex-col items-center gap-unit-5 sm:flex-row">
          {hoveredSlice && (
            <div
              role="tooltip"
              className="pointer-events-none absolute -top-unit-2 right-0 z-10 rounded-control bg-text px-unit-2.5 py-unit-1 text-xs text-surface tabular-nums shadow-card"
            >
              {hoveredSlice.tooltipText}
            </div>
          )}

          <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="h-40 w-40 -rotate-90"
              role="img"
              aria-label="Pay mix donut chart"
            >
              <circle
                cx="60"
                cy="60"
                r={DONUT_RADIUS}
                fill="none"
                strokeWidth="16"
                className="stroke-surface-2"
              />
              {slices.map((slice) => (
                <circle
                  key={slice.key}
                  cx="60"
                  cy="60"
                  r={DONUT_RADIUS}
                  fill="none"
                  strokeWidth="16"
                  strokeDasharray={`${slice.dashLength} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={slice.dashOffset}
                  tabIndex={0}
                  aria-label={slice.tooltipText}
                  onMouseEnter={() => setHoveredSlice(slice)}
                  onMouseLeave={() => setHoveredSlice(null)}
                  onFocus={() => setHoveredSlice(slice)}
                  onBlur={() => setHoveredSlice(null)}
                  className={`${SLICE_STROKE_CLASS[slice.key]} cursor-pointer transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2`}
                >
                  <title>{slice.tooltipText}</title>
                </circle>
              ))}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center tabular-nums">
              <span className="text-sm font-medium text-text">
                {formatCompactUsd(payMix.totalPayUsd)}
              </span>
              <span className="fs-2xs text-text-2">Total cost</span>
            </div>
          </div>

          <div className="flex w-full flex-1 flex-col gap-unit-3 tabular-nums">
            {slices.map((slice) => (
              <div
                key={slice.key}
                className="flex items-center justify-between gap-unit-2"
              >
                <div className="flex items-center gap-unit-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-pill ${SLICE_DOT_CLASS[slice.key]}`}
                  />
                  <span className="text-xs text-text">{slice.label}</span>
                </div>
                <span className="text-xs text-text-2">
                  {slice.percentage}% ({formatDashboardUsd(slice.amountUsd)})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </BentoCard>
  );
}
