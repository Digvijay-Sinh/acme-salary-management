"use client";

import * as React from "react";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { StatusChip } from "@/components/shared/status-chip";
import { computeUsdEquivalent } from "@/services/employees.service";
import {
  classifyBasePay,
  computeLocalPayBand,
  mapBandStatusToChip,
} from "@/services/pay-band-engine";
import { formatBandCurrency } from "@/services/pay-bands.service";
import type { Currency } from "@/services/currencies.service";
import type { JobGroup } from "@/services/job-groups.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";
import type { PayBand } from "@/services/pay-bands.service";

export interface PayBandCheckCardProps {
  orgLevel?: OrgLevel;
  jobGroup?: JobGroup;
  location?: Location;
  currency?: Currency;
  payBand?: PayBand;
  basePay: number;
  totalPay: number;
}

function getCompaRatioLabel(ratio: number): string {
  if (ratio < 0.85) return "Low";
  if (ratio <= 1.05) return "Strong";
  if (ratio <= 1.2) return "High";
  return "Above";
}

function computeMarkerPercent(
  basePay: number,
  localMin: number,
  localMax: number
): number {
  if (localMax <= localMin) {
    return 50;
  }
  const raw = ((basePay - localMin) / (localMax - localMin)) * 100;
  return Math.max(2, Math.min(98, Math.round(raw)));
}

export function PayBandCheckCard({
  orgLevel,
  jobGroup,
  location,
  currency,
  payBand,
  basePay,
  totalPay,
}: PayBandCheckCardProps) {
  const symbol = currency?.symbol ?? "$";
  const usdRate = currency?.usdExchangeRate ?? 1;
  const multiplierPct = location
    ? Math.round(location.payMultiplier * 100)
    : 100;

  const contextLabel =
    orgLevel && jobGroup && location
      ? `${orgLevel.code} × ${jobGroup.code} · ${location.country} (${multiplierPct}%)`
      : "Select level, job group, and location";

  const localBand =
    payBand && location && currency
      ? computeLocalPayBand(
          {
            minBasePayUsd: payBand.minBasePayUsd,
            midBasePayUsd: payBand.midBasePayUsd,
            maxBasePayUsd: payBand.maxBasePayUsd,
          },
          {
            payMultiplier: location.payMultiplier,
            usdExchangeRate: usdRate,
          }
        )
      : null;

  const safeBase = Number.isFinite(basePay) && basePay >= 0 ? basePay : 0;
  const classification = localBand
    ? classifyBasePay(safeBase, localBand)
    : null;

  const compaRatio =
    localBand && localBand.localMid > 0
      ? Number((safeBase / localBand.localMid).toFixed(2))
      : null;

  const markerPct = localBand
    ? computeMarkerPercent(safeBase, localBand.localMin, localBand.localMax)
    : 50;

  const usdEquivalent = computeUsdEquivalent(totalPay, usdRate);

  return (
    <BentoCard
      title="Pay band check"
      description={contextLabel}
      action={
        classification ? (
          <StatusChip status={mapBandStatusToChip(classification.status).status} />
        ) : (
          <StatusChip status="neutral" label="No band configured" />
        )
      }
      contentClassName="flex flex-col gap-unit-4"
    >
      {localBand ? (
        <InnerPanel className="flex flex-col gap-unit-3">
          <div className="flex items-center justify-between tabular-nums">
            <div className="flex flex-col">
              <span className="fs-2xs text-text-3">Min</span>
              <span className="text-xs font-medium text-text">
                {formatBandCurrency(localBand.localMin, symbol)}
              </span>
            </div>
            <div className="flex flex-col text-center">
              <span className="fs-2xs text-text-3">Middle</span>
              <span className="text-xs font-medium text-text">
                {formatBandCurrency(localBand.localMid, symbol)}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="fs-2xs text-text-3">Max</span>
              <span className="text-xs font-medium text-text">
                {formatBandCurrency(localBand.localMax, symbol)}
              </span>
            </div>
          </div>

          <div className="relative h-3 rounded-pill bg-bg-subtle">
            <div className="absolute inset-y-0 left-0 w-full rounded-pill bg-heat-4" />
            <div
              aria-hidden="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3.5 rounded-pill bg-yellow border-2 border-text"
              style={{ left: `${markerPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-unit-2 border-t border-border-subtle tabular-nums">
            <span className="fs-2xs text-text-2">
              Compa-ratio (Base ÷ Midpoint)
            </span>
            <span className="text-xs font-medium text-text">
              {compaRatio !== null
                ? `${compaRatio.toFixed(2)} · ${getCompaRatioLabel(compaRatio)}`
                : "—"}
            </span>
          </div>
        </InnerPanel>
      ) : (
        <InnerPanel>
          <p className="text-xs text-text-2">
            No pay band configured for this level &amp; job group. You can still
            save this employee and configure the pay band later.
          </p>
        </InnerPanel>
      )}

      <InnerPanel className="flex items-center justify-between gap-unit-2">
        <div className="flex flex-col">
          <span className="text-xs text-text-2">USD reporting value</span>
          <span className="fs-2xs text-text-3 tabular-nums">
            {currency
              ? `Fixed rate: 1 USD = ${currency.usdExchangeRate} ${currency.code}`
              : "Select a currency"}
          </span>
        </div>
        <span
          data-testid="usd-reporting-value"
          className="text-lg font-medium text-text tabular-nums"
        >
          {formatBandCurrency(usdEquivalent, "$")}
        </span>
      </InnerPanel>
    </BentoCard>
  );
}
