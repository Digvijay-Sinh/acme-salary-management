"use client";

import * as React from "react";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { StatusChip } from "@/components/shared/status-chip";
import type { EmployeeSalaryDetail } from "@/services/employees.service";
import { formatBandCurrency } from "@/services/pay-bands.service";

export interface SalaryHistoryCardProps {
  history: EmployeeSalaryDetail[];
  currencySymbols: Map<string, string>;
}

export function SalaryHistoryCard({
  history,
  currencySymbols,
}: SalaryHistoryCardProps) {
  return (
    <BentoCard
      title="Salary history"
      description="Versioned compensation snapshots preserved for payroll and audit."
      contentClassName="flex flex-col gap-unit-3"
    >
      {history.length === 0 ? (
        <p className="text-xs text-text-2">No salary records available.</p>
      ) : (
        history.map((entry) => {
          const symbol = currencySymbols.get(entry.currencyCode) ?? "";
          return (
            <InnerPanel
              key={entry.id}
              className="flex flex-col gap-unit-2 tabular-nums"
            >
              <div className="flex items-center justify-between gap-unit-2">
                <span className="text-sm font-medium text-text">
                  {formatBandCurrency(entry.totalPay, symbol)}{" "}
                  <span className="text-xs text-text-2">
                    {entry.currencyCode}
                  </span>
                </span>
                {entry.isCurrent ? (
                  <StatusChip status="active" label="Current" />
                ) : (
                  <StatusChip status="neutral" label="Previous" />
                )}
              </div>
              <div className="fs-2xs text-text-2 flex flex-wrap items-center justify-between gap-unit-2">
                <span>
                  Base {formatBandCurrency(entry.basePay, symbol)} · Bonus{" "}
                  {formatBandCurrency(entry.bonus, symbol)} · Allowances{" "}
                  {formatBandCurrency(entry.allowances, symbol)}
                </span>
                <span>
                  {entry.effectiveFrom}
                  {entry.effectiveTo ? ` → ${entry.effectiveTo}` : " → Present"}
                </span>
              </div>
            </InnerPanel>
          );
        })
      )}
    </BentoCard>
  );
}
