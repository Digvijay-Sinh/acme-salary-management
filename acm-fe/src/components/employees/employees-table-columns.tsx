"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Pencil,
  UserMinus,
} from "lucide-react";
import type { DataTableColumn } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  computeUsdEquivalent,
  type Employee,
  type EmployeeDirectoryQuery,
  type EmployeeSortBy,
} from "@/services/employees.service";
import { mapBandStatusToChip } from "@/services/pay-band-engine";
import { formatBandCurrency } from "@/services/pay-bands.service";

interface BuildColumnsOptions {
  query: EmployeeDirectoryQuery;
  onSort: (column: EmployeeSortBy) => void;
  onMarkLeft: (employee: Employee) => void;
}

function SortableHeader({
  label,
  column,
  query,
  onSort,
}: {
  label: string;
  column: EmployeeSortBy;
  query: EmployeeDirectoryQuery;
  onSort: (column: EmployeeSortBy) => void;
}) {
  const isActive = query.sortBy === column;
  const Icon = !isActive
    ? ArrowUpDown
    : query.sortOrder === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      className="inline-flex items-center gap-unit-1 rounded-control text-left font-medium text-text-2 bento-transition hover:text-text focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
    >
      <span>{label}</span>
      <Icon
        className={isActive ? "size-3.5 text-purple" : "size-3.5 text-text-3"}
        aria-hidden="true"
      />
    </button>
  );
}

export function buildEmployeeColumns({
  query,
  onSort,
  onMarkLeft,
}: BuildColumnsOptions): DataTableColumn<Employee>[] {
  return [
    {
      key: "employee",
      header: (
        <SortableHeader
          label="Employee"
          column="name"
          query={query}
          onSort={onSort}
        />
      ),
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/employees/${row.id}`}
            className="text-sm font-medium text-text hover:text-purple hover:underline"
          >
            {row.fullName}
          </Link>
          <span className="fs-2xs text-text-3 tabular-nums">
            {row.employeeCode}
            {row.jobTitle ? ` · ${row.jobTitle}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "org",
      header: "Country & dept",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="text-sm text-text">{row.location.country}</span>
          <span className="fs-2xs text-text-2">{row.department.name}</span>
        </div>
      ),
    },
    {
      key: "level",
      header: (
        <SortableHeader
          label="Level"
          column="level"
          query={query}
          onSort={onSort}
        />
      ),
      cell: (row) => (
        <span className="text-xs text-text">
          {row.orgLevel.code} {row.orgLevel.name}
        </span>
      ),
    },
    {
      key: "salary",
      header: (
        <SortableHeader
          label="Yearly salary"
          column="salary"
          query={query}
          onSort={onSort}
        />
      ),
      cell: (row) => {
        const sal = row.currentSalary;
        if (!sal) return <span className="text-xs text-text-3">—</span>;
        const symbol =
          sal.currency?.symbol ?? row.location.currency?.symbol ?? "";
        const usdRate =
          sal.currency?.usdExchangeRate ??
          row.location.currency?.usdExchangeRate ??
          1;
        const usdEquiv = computeUsdEquivalent(sal.totalPay, usdRate);
        return (
          <div className="flex flex-col tabular-nums">
            <span className="text-sm font-medium text-text">
              {formatBandCurrency(sal.totalPay, symbol)} {sal.currencyCode}
            </span>
            <span className="fs-2xs text-text-2">
              {formatBandCurrency(usdEquiv, "$")} USD
            </span>
          </div>
        );
      },
    },
    {
      key: "band",
      header: "Pay band",
      cell: (row) => {
        const chip = mapBandStatusToChip(row.bandStatus);
        return <StatusChip status={chip.status} label={chip.label} />;
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (row) =>
        row.status === "ACTIVE" ? (
          <StatusChip status="active" label="Active" />
        ) : (
          <StatusChip status="neutral" label="Left" />
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      cell: (row) => (
        <div className="inline-flex items-center justify-end gap-unit-1">
          <Link
            href={`/employees/${row.id}`}
            aria-label={`View or edit ${row.fullName}`}
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
          >
            <Pencil aria-hidden="true" />
          </Link>
          {row.status === "ACTIVE" && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={`Mark ${row.fullName} as left`}
              className="text-orange hover:bg-orange/14"
              onClick={() => onMarkLeft(row)}
            >
              <UserMinus aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];
}
