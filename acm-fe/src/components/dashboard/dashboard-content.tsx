"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { DashboardBreakdownRow } from "@/components/dashboard/dashboard-breakdown-row";
import { DashboardKpiRow } from "@/components/dashboard/dashboard-kpi-row";
import { DashboardLatestChangesCard } from "@/components/dashboard/dashboard-latest-changes-card";
import { DashboardPayMixRow } from "@/components/dashboard/dashboard-pay-mix-row";
import { PayInsideBandCard } from "@/components/dashboard/pay-inside-band-card";
import { RecentSalaryChangesCard } from "@/components/dashboard/recent-salary-changes-card";
import {
  FormSelect,
  type SelectOption,
} from "@/components/shared/form/form-select";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  EMPTY_DASHBOARD_FILTERS,
  fetchDashboardData,
  type DashboardData,
  type DashboardFilters,
} from "@/services/dashboard.service";
import type { Department } from "@/services/departments.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";

export interface DashboardContentProps {
  initialData: DashboardData;
  countries: Location[];
  departments: Department[];
  orgLevels: OrgLevel[];
}

const ALL_VALUE = "__all__";

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function DashboardContent({
  initialData,
  countries,
  departments,
  orgLevels,
}: DashboardContentProps) {
  const [data, setData] = React.useState<DashboardData>(initialData);
  const [filters, setFilters] = React.useState<DashboardFilters>(
    EMPTY_DASHBOARD_FILTERS
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const countryOptions = React.useMemo<SelectOption[]>(() => {
    const uniqueCountries = Array.from(
      new Set(countries.map((loc) => loc.country))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { value: ALL_VALUE, label: "All countries" },
      ...uniqueCountries.map((country) => ({ value: country, label: country })),
    ];
  }, [countries]);

  const departmentOptions = React.useMemo<SelectOption[]>(() => {
    const sorted = [...departments].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return [
      { value: ALL_VALUE, label: "All departments" },
      ...sorted.map((dept) => ({ value: dept.code, label: dept.name })),
    ];
  }, [departments]);

  const orgLevelOptions = React.useMemo<SelectOption[]>(() => {
    const sorted = [...orgLevels].sort((a, b) => a.rankOrder - b.rankOrder);
    return [
      { value: ALL_VALUE, label: "All levels" },
      ...sorted.map((lvl) => ({
        value: lvl.code,
        label: `${lvl.code} · ${lvl.name}`,
      })),
    ];
  }, [orgLevels]);

  const applyFilters = React.useCallback(async (nextFilters: DashboardFilters) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setFilters(nextFilters);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const nextData = await fetchDashboardData(nextFilters, controller.signal);
      if (abortControllerRef.current === controller) {
        setData(nextData);
        setIsLoading(false);
      }
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) {
        return;
      }
      if (abortControllerRef.current === controller) {
        setErrorMessage(
          getApiErrorMessage(error, "Failed to load dashboard metrics.")
        );
        setIsLoading(false);
      }
    }
  }, []);

  const handleFilterChange = (
    key: keyof DashboardFilters,
    value: string
  ) => {
    void applyFilters({
      ...filters,
      [key]: value === ALL_VALUE ? "" : value,
    });
  };

  const handleReset = () => {
    void applyFilters(EMPTY_DASHBOARD_FILTERS);
  };

  return (
    <div className="flex flex-col gap-unit-4">
      <div className="flex flex-wrap items-end justify-between gap-unit-3 px-unit-1">
        <div>
          <h1 className="text-lg font-medium text-text">How we pay people</h1>
          <p className="mt-unit-1 text-xs text-text-2 text-balance">
            All cards and charts reflect the active filters below, reported in
            USD.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-unit-2">
          <FormSelect
            id="filter-country"
            aria-label="Filter by country"
            options={countryOptions}
            value={filters.country || ALL_VALUE}
            onValueChange={(val) => handleFilterChange("country", val)}
          />

          <FormSelect
            id="filter-dept"
            aria-label="Filter by department"
            options={departmentOptions}
            value={filters.department || ALL_VALUE}
            onValueChange={(val) => handleFilterChange("department", val)}
          />

          <FormSelect
            id="filter-level"
            aria-label="Filter by level"
            options={orgLevelOptions}
            value={filters.orgLevel || ALL_VALUE}
            onValueChange={(val) => handleFilterChange("orgLevel", val)}
          />

          <Button
            id="reset-filters-btn"
            type="button"
            variant="outline"
            onClick={handleReset}
          >
            <RotateCcw aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-control border border-orange/30 bg-orange/14 px-unit-4 py-unit-3 text-xs text-orange-ink dark:text-orange"
        >
          {errorMessage}
        </div>
      )}

      <DashboardKpiRow
        kpis={data.kpis}
        filters={filters}
        isLoading={isLoading}
      />

      <DashboardPayMixRow
        kpis={data.kpis}
        payMix={data.payMix}
        salarySpread={data.salarySpread}
        isLoading={isLoading}
      />

      <DashboardBreakdownRow
        byCountry={data.byCountry}
        byDepartment={data.byDepartment}
        byOrgLevel={data.byOrgLevel}
        filters={filters}
        isLoading={isLoading}
      />

      <section
        aria-label="Latest activity and band position"
        className="grid grid-cols-1 items-stretch gap-unit-4 lg:grid-cols-12"
      >
        <DashboardLatestChangesCard
          changes={data.latestChanges}
          isLoading={isLoading}
        />

        <div className="flex flex-col gap-unit-4 lg:col-span-5">
          <PayInsideBandCard
            bandThirds={data.bandThirds}
            filters={filters}
            isLoading={isLoading}
          />
          <RecentSalaryChangesCard
            recentSalaryChanges={data.recentSalaryChanges}
            isLoading={isLoading}
          />
        </div>
      </section>
    </div>
  );
}
