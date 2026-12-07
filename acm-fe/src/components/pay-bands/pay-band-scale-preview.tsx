"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Typography } from "@/components/shared/typography";
import { type Location } from "@/services/locations.service";
import {
  computeBandSpreadPercent,
  computeLocalPayBand,
} from "@/services/pay-band-engine";
import { formatBandCurrency } from "@/services/pay-bands.service";

export interface PayBandScalePreviewProps {
  orgLevelCode: string;
  jobGroupName: string;
  minBasePayUsd: number;
  midBasePayUsd: number;
  maxBasePayUsd: number;
  locations: Location[];
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function PayBandScalePreview({
  orgLevelCode,
  jobGroupName,
  minBasePayUsd,
  midBasePayUsd,
  maxBasePayUsd,
  locations,
}: PayBandScalePreviewProps) {
  const safeMin = safeNonNegative(minBasePayUsd);
  const safeMid = safeNonNegative(midBasePayUsd);
  const safeMax = safeNonNegative(maxBasePayUsd);
  const spread = computeBandSpreadPercent(safeMin, safeMax);

  const [selectedIds, setSelectedIds] = React.useState<string[] | null>(null);
  const effectiveSelectedIds =
    selectedIds ?? locations.slice(0, 3).map((loc) => loc.id);

  function toggleLocation(locationId: string) {
    const base = effectiveSelectedIds;
    setSelectedIds(
      base.includes(locationId)
        ? base.filter((id) => id !== locationId)
        : [...base, locationId]
    );
  }

  const previewLocations = locations.filter((loc) =>
    effectiveSelectedIds.includes(loc.id)
  );

  const subtitle =
    orgLevelCode && jobGroupName
      ? `${orgLevelCode} · ${jobGroupName}`
      : orgLevelCode || jobGroupName || "Select org level & job group";

  return (
    <aside
      aria-label="Scale and multiplier preview"
      className="flex flex-col gap-unit-4 rounded-inner border border-border bg-surface-2 p-unit-4"
    >
      <div className="flex items-start justify-between gap-unit-2">
        <div className="min-w-0">
          <Typography as="h3" variant="md">
            Scale &amp; multiplier preview
          </Typography>
          <Typography as="p" variant="xs" tone="secondary" className="truncate">
            {subtitle}
          </Typography>
        </div>
        <span
          data-testid="preview-spread-badge"
          className="inline-flex shrink-0 items-center rounded-pill border border-green/30 bg-green/14 px-unit-2.5 py-unit-1 text-2xs font-medium whitespace-nowrap tabular-nums text-green-ink dark:text-green"
        >
          {spread}% spread
        </span>
      </div>

      <div className="flex flex-col gap-unit-2 rounded-inner border border-border-subtle bg-surface p-unit-3 tabular-nums">
        <div className="flex items-center justify-between text-2xs text-text-2">
          <span>Min</span>
          <span>Midpoint</span>
          <span>Max</span>
        </div>
        <div className="flex items-center justify-between text-xs font-medium text-text">
          <span data-testid="preview-usd-min">
            {formatBandCurrency(safeMin, "$")}
          </span>
          <span data-testid="preview-usd-mid">
            {formatBandCurrency(safeMid, "$")}
          </span>
          <span data-testid="preview-usd-max">
            {formatBandCurrency(safeMax, "$")}
          </span>
        </div>
        <div className="mt-unit-1 h-2.5 rounded-pill bg-heat-4" />
      </div>

      <div className="flex flex-col gap-unit-2 border-t border-border-subtle pt-unit-3">
        <Typography as="span" variant="xs" tone="secondary">
          Combined with Location multipliers
        </Typography>

        {locations.length === 0 ? (
          <Typography as="p" variant="xs" tone="muted">
            No locations configured yet.
          </Typography>
        ) : (
          <>
            <div className="flex flex-wrap gap-unit-2">
              {locations.map((loc) => {
                const checked = effectiveSelectedIds.includes(loc.id);
                return (
                  <label
                    key={loc.id}
                    className="inline-flex cursor-pointer items-center gap-unit-1.5 rounded-pill border border-border-subtle bg-surface px-unit-2 py-unit-1 text-2xs text-text"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleLocation(loc.id)}
                      aria-label={`Preview ${loc.country}`}
                    />
                    <span>{loc.country}</span>
                  </label>
                );
              })}
            </div>

            {previewLocations.length === 0 ? (
              <Typography as="p" variant="xs" tone="muted">
                Select at least one location to preview local bands.
              </Typography>
            ) : (
              <div className="flex flex-col gap-unit-2 pt-unit-1">
                {previewLocations.map((loc) => {
                  const local = computeLocalPayBand(
                    {
                      minBasePayUsd: safeMin,
                      midBasePayUsd: safeMid,
                      maxBasePayUsd: safeMax,
                    },
                    {
                      payMultiplier: loc.payMultiplier,
                      usdExchangeRate: loc.currency.usdExchangeRate,
                    }
                  );
                  const multiplierPct = Math.round(loc.payMultiplier * 100);
                  const sym = loc.currency.symbol;

                  return (
                    <div
                      key={loc.id}
                      data-testid={`preview-location-${loc.id}`}
                      className="flex flex-col gap-unit-0.5 rounded-control border border-border-subtle bg-surface px-unit-3 py-unit-2 tabular-nums"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-text">
                        <span>
                          {loc.country} ({multiplierPct}% · {loc.currency.code})
                        </span>
                        <span className="text-text-2">
                          {formatBandCurrency(local.localMid, sym)} mid
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-2xs text-text-2">
                        <span>Min {formatBandCurrency(local.localMin, sym)}</span>
                        <span>Max {formatBandCurrency(local.localMax, sym)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
