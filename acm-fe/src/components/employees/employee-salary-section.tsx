"use client";

import * as React from "react";
import type { Control } from "react-hook-form";
import { InnerPanel } from "@/components/shared/bento-card";
import { FormSelect } from "@/components/shared/form/form-select";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { Currency } from "@/services/currencies.service";
import type { EmployeeFormValues } from "@/services/employees.service";
import { formatBandCurrency } from "@/services/pay-bands.service";

export interface PayMixSummary {
  totalPay: number;
  basePct: number;
  bonusPct: number;
  allowancesPct: number;
}

export interface EmployeeSalarySectionProps {
  control: Control<EmployeeFormValues>;
  currencies: Currency[];
  isLeft: boolean;
  symbol: string;
  payMix: PayMixSummary;
}

export function EmployeeSalarySection({
  control,
  currencies,
  isLeft,
  symbol,
  payMix,
}: EmployeeSalarySectionProps) {
  return (
    <section className="flex flex-col gap-unit-4 pt-unit-4 border-t border-border-subtle">
      <div className="flex flex-wrap items-start justify-between gap-unit-3">
        <div>
          <h2 className="fs-md text-text">Salary breakdown</h2>
          <p className="text-xs text-text-2">
            Enter base, bonus, and allowances in local currency. Total pay
            updates automatically.
          </p>
        </div>
        <FormSelect
          control={control}
          name="currencyCode"
          label="Currency"
          size="sm"
          disabled={isLeft}
          containerClassName="w-36"
          options={currencies.map((c) => ({
            value: c.code,
            label: `${c.code} (${c.symbol})`,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-unit-4">
        {(
          [
            { name: "basePay", label: "Base salary (yearly)" },
            { name: "bonus", label: "Annual bonus" },
            { name: "allowances", label: "Allowances" },
          ] as const
        ).map(({ name, label }) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={isLeft}
                    className="tabular-nums"
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ""
                          ? Number.NaN
                          : Number(e.target.value)
                      )
                    }
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>

      <InnerPanel className="flex flex-col gap-unit-3">
        <div className="flex flex-wrap items-center justify-between gap-unit-2">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-text">
              Total yearly pay
            </span>
            <span className="text-xs text-text-2 tabular-nums">
              Base {payMix.basePct}% · Bonus {payMix.bonusPct}% · Allowances{" "}
              {payMix.allowancesPct}%
            </span>
          </div>
          <span
            data-testid="total-yearly-pay"
            className="fs-lg text-text tabular-nums"
          >
            {formatBandCurrency(payMix.totalPay, symbol)}
          </span>
        </div>
        <div className="h-2.5 w-full rounded-pill bg-bg-subtle overflow-hidden flex">
          <div
            className="h-full bg-purple"
            style={{ width: `${payMix.basePct}%` }}
            title="Base salary"
          />
          <div
            className="h-full bg-green"
            style={{ width: `${payMix.bonusPct}%` }}
            title="Annual bonus"
          />
          <div
            className="h-full bg-yellow"
            style={{ width: `${payMix.allowancesPct}%` }}
            title="Allowances"
          />
        </div>
      </InnerPanel>
    </section>
  );
}
