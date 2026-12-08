"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, UserMinus, UserPlus, Users } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  computeUsdEquivalent,
  type Employee,
} from "@/services/employees.service";
import {
  mapBandStatusToChip,
} from "@/services/pay-band-engine";
import { formatBandCurrency } from "@/services/pay-bands.service";
import { MarkLeftDialog } from "./mark-left-dialog";

export interface EmployeesListWorkspaceProps {
  initialEmployees?: Employee[];
}

export function EmployeesListWorkspace({
  initialEmployees = [],
}: EmployeesListWorkspaceProps) {
  const router = useRouter();
  const [employees, setEmployees] = React.useState<Employee[]>(initialEmployees);
  const [markLeftTarget, setMarkLeftTarget] = React.useState<Employee | null>(
    null
  );

  const columns: DataTableColumn<Employee>[] = [
    {
      key: "employee",
      header: "Employee",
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
      header: "Level",
      cell: (row) => (
        <span className="text-xs text-text">{row.orgLevel.code}</span>
      ),
    },
    {
      key: "salary",
      header: "Yearly salary",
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
              onClick={() => setMarkLeftTarget(row)}
            >
              <UserMinus aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-unit-4">
      <div className="flex flex-wrap items-end justify-between gap-unit-3 px-unit-1">
        <div className="flex flex-col gap-unit-1">
          <h1 className="fs-lg text-text">Employees</h1>
          <p className="text-xs text-text-2 tabular-nums">
            {employees.length} employee{employees.length === 1 ? "" : "s"} in
            directory
          </p>
        </div>
        <Link
          href="/employees/new"
          className={buttonVariants({ variant: "default", size: "sm" })}
        >
          <UserPlus aria-hidden="true" />
          <span>Add employee</span>
        </Link>
      </div>

      <BentoCard>
        {employees.length === 0 ? (
          <div className="flex flex-col items-center gap-unit-2 py-unit-6 text-center">
            <Users className="size-6 text-text-3" aria-hidden="true" />
            <p className="text-sm font-medium text-text">No employees found</p>
            <p className="text-xs text-text-2">
              Add your first employee to check pay bands and track salary
              history.
            </p>
            <Link
              href="/employees/new"
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              <UserPlus aria-hidden="true" />
              <span>Add employee</span>
            </Link>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={employees}
            getRowId={(row) => row.id}
          />
        )}
      </BentoCard>

      <MarkLeftDialog
        employee={markLeftTarget}
        open={Boolean(markLeftTarget)}
        onOpenChange={(open) => {
          if (!open) setMarkLeftTarget(null);
        }}
        onMarkedAsLeft={(updated) => {
          setEmployees((prev) =>
            prev.map((emp) => (emp.id === updated.id ? updated : emp))
          );
          router.refresh();
        }}
      />
    </div>
  );
}
