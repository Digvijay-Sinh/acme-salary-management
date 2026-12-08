"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { FormSelect, type SelectOption } from "@/components/shared/form/form-select";
import { ActionChip } from "@/components/shared/status-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Department } from "@/services/departments.service";
import type {
  EmployeeBandCounts,
  EmployeeBandFilter,
  EmployeeDirectoryQuery,
  EmployeeStatusFilter,
} from "@/services/employees.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";

export interface EmployeesFilterBarProps {
  query: EmployeeDirectoryQuery;
  searchValue: string;
  countries: Location[];
  departments: Department[];
  orgLevels: OrgLevel[];
  bandCounts: EmployeeBandCounts;
  onSearchChange: (value: string) => void;
  onCountryChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onStatusChange: (value: EmployeeStatusFilter) => void;
  onBandChange: (value: EmployeeBandFilter | "") => void;
  onClearFilters: () => void;
}

const ALL_VALUE = "__all__";

export function EmployeesFilterBar({
  query,
  searchValue,
  countries,
  departments,
  orgLevels,
  bandCounts,
  onSearchChange,
  onCountryChange,
  onDepartmentChange,
  onLevelChange,
  onStatusChange,
  onBandChange,
  onClearFilters,
}: EmployeesFilterBarProps) {
  const countryOptions = React.useMemo<SelectOption[]>(() => {
    const sorted = [...countries].sort((a, b) =>
      a.country.localeCompare(b.country)
    );
    return [
      { value: ALL_VALUE, label: `All countries (${sorted.length})` },
      ...sorted.map((loc) => ({
        value: loc.country,
        label: loc.country,
      })),
    ];
  }, [countries]);

  const departmentOptions = React.useMemo<SelectOption[]>(() => {
    const sorted = [...departments].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return [
      { value: ALL_VALUE, label: "All departments" },
      ...sorted.map((dept) => ({
        value: dept.code,
        label: dept.name,
      })),
    ];
  }, [departments]);

  const levelOptions = React.useMemo<SelectOption[]>(() => {
    const sorted = [...orgLevels].sort((a, b) => a.rankOrder - b.rankOrder);
    return [
      { value: ALL_VALUE, label: "All levels" },
      ...sorted.map((lvl) => ({
        value: lvl.code,
        label: `${lvl.code} ${lvl.name}`,
      })),
    ];
  }, [orgLevels]);

  const statusOptions: SelectOption[] = [
    { value: "active", label: "Status: Active" },
    { value: "left", label: "Status: Left" },
    { value: "all", label: "Status: All" },
  ];

  const bandPills: Array<{
    key: EmployeeBandFilter | "";
    label: string;
    count: number;
  }> = [
    { key: "", label: "All", count: bandCounts.all },
    { key: "within", label: "Within band", count: bandCounts.within },
    { key: "below", label: "Below band", count: bandCounts.below },
    { key: "above", label: "Above band", count: bandCounts.above },
  ];

  return (
    <BentoCard contentClassName="flex flex-col gap-unit-4">
      <div className="grid grid-cols-1 items-center gap-unit-3 md:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-unit-3 size-4 -translate-y-1/2 text-text-3"
            aria-hidden="true"
          />
          <Input
            id="employee-search"
            type="search"
            aria-label="Search employees"
            placeholder="Search name, ID (ACM-4821), or role..."
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-unit-8"
          />
        </div>

        <div className="lg:col-span-2">
          <FormSelect
            id="filter-country"
            aria-label="Filter by country"
            options={countryOptions}
            value={query.country || ALL_VALUE}
            onValueChange={(val) =>
              onCountryChange(val === ALL_VALUE ? "" : val)
            }
          />
        </div>

        <div className="lg:col-span-2">
          <FormSelect
            id="filter-department"
            aria-label="Filter by department"
            options={departmentOptions}
            value={query.department || ALL_VALUE}
            onValueChange={(val) =>
              onDepartmentChange(val === ALL_VALUE ? "" : val)
            }
          />
        </div>

        <div className="lg:col-span-2">
          <FormSelect
            id="filter-level"
            aria-label="Filter by level"
            options={levelOptions}
            value={query.level || ALL_VALUE}
            onValueChange={(val) => onLevelChange(val === ALL_VALUE ? "" : val)}
          />
        </div>

        <div className="lg:col-span-2">
          <FormSelect
            id="filter-status"
            aria-label="Filter by employment status"
            options={statusOptions}
            value={query.status}
            onValueChange={(val) =>
              onStatusChange((val as EmployeeStatusFilter) || "active")
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-unit-3 border-t border-border-subtle pt-unit-3">
        <div className="flex flex-wrap items-center gap-unit-2">
          <span className="text-xs text-text-2">Pay band:</span>
          {bandPills.map((pill) => (
            <ActionChip
              key={pill.key || "all"}
              selected={query.band === pill.key}
              onClick={() => onBandChange(pill.key)}
              className="tabular-nums"
            >
              {pill.label} ({pill.count.toLocaleString()})
            </ActionChip>
          ))}
        </div>

        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={onClearFilters}
          className="h-auto px-unit-2 py-unit-1 text-xs text-purple-ink dark:text-purple-soft"
        >
          Clear filters
        </Button>
      </div>
    </BentoCard>
  );
}
