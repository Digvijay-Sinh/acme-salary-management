"use client";

import * as React from "react";
import { History } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import type { Currency } from "@/services/currencies.service";
import type { Employee } from "@/services/employees.service";
import type { JobGroup } from "@/services/job-groups.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";
import type { PayBand } from "@/services/pay-bands.service";
import { PayBandCheckCard } from "./pay-band-check-card";
import { SalaryHistoryCard } from "./salary-history-card";

export interface EmployeeLifecycleSidebarProps {
  orgLevel?: OrgLevel;
  jobGroup?: JobGroup;
  location?: Location;
  currency?: Currency;
  payBand?: PayBand;
  basePay: number;
  totalPay: number;
  hrManagerName?: string | null;
  isEditing: boolean;
  employee?: Employee;
  currencySymbols: Map<string, string>;
}

export function EmployeeLifecycleSidebar({
  orgLevel,
  jobGroup,
  location,
  currency,
  payBand,
  basePay,
  totalPay,
  hrManagerName,
  isEditing,
  employee,
  currencySymbols,
}: EmployeeLifecycleSidebarProps) {
  return (
    <aside className="lg:col-span-4 flex flex-col gap-unit-4">
      <PayBandCheckCard
        orgLevel={orgLevel}
        jobGroup={jobGroup}
        location={location}
        currency={currency}
        payBand={payBand}
        basePay={basePay}
        totalPay={totalPay}
      />

      <BentoCard
        title={
          <span className="inline-flex items-center gap-unit-2">
            <History className="size-4 text-purple" aria-hidden="true" />
            <span>Automatic audit record</span>
          </span>
        }
      >
        <p className="text-xs text-text-2">
          Saving creates a permanent, read-only audit entry recording{" "}
          {hrManagerName ?? "the current HR Manager"}, the timestamp, and any
          profile or salary changes.
        </p>
      </BentoCard>

      {isEditing && employee?.salaryHistory && (
        <SalaryHistoryCard
          history={employee.salaryHistory}
          currencySymbols={currencySymbols}
        />
      )}
    </aside>
  );
}
