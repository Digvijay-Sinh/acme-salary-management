"use client";

import * as React from "react";
import { FormSelect, type SelectOption } from "@/components/shared/form/form-select";
import { Button } from "@/components/ui/button";
import type {
  EmployeePagination,
  EmployeeStatusFilter,
} from "@/services/employees.service";
import { cn } from "cn";

export interface EmployeesPaginationFooterProps {
  pagination: EmployeePagination;
  statusFilter: EmployeeStatusFilter;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: 25 | 50 | 100) => void;
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "25", label: "25 / page" },
  { value: "50", label: "50 / page" },
  { value: "100", label: "100 / page" },
];

export function buildPageTokens(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis-left" | "ellipsis-right"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const tokens: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) tokens.push("ellipsis-left");
  for (let p = start; p <= end; p++) {
    tokens.push(p);
  }
  if (end < totalPages - 1) tokens.push("ellipsis-right");
  tokens.push(totalPages);
  return tokens;
}

export function EmployeesPaginationFooter({
  pagination,
  statusFilter,
  onPageChange,
  onPageSizeChange,
}: EmployeesPaginationFooterProps) {
  const { page, pageSize, totalCount, totalPages } = pagination;
  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(totalCount, page * pageSize);
  const statusLabel =
    statusFilter === "active"
      ? " active"
      : statusFilter === "left"
        ? " left"
        : "";
  const pageTokens = buildPageTokens(page, totalPages);

  return (
    <footer className="flex flex-wrap items-center justify-between gap-unit-3 border-t border-border-subtle pt-unit-3">
      <p className="text-xs text-text-2 tabular-nums">
        {totalCount === 0
          ? "0 results"
          : `${startRow.toLocaleString()}–${endRow.toLocaleString()} of ${totalCount.toLocaleString()}${statusLabel} · Page ${page.toLocaleString()} of ${Math.max(1, totalPages).toLocaleString()}`}
      </p>

      <div className="flex flex-wrap items-center gap-unit-2">
        <div className="w-28">
          <FormSelect
            id="directory-page-size"
            aria-label="Rows per page"
            size="sm"
            options={PAGE_SIZE_OPTIONS}
            value={String(pageSize)}
            onValueChange={(val) => {
              const next = Number.parseInt(val, 10);
              if (next === 25 || next === 50 || next === 100) {
                onPageSizeChange(next);
              }
            }}
          />
        </div>

        <div className="flex items-center gap-unit-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>

          {pageTokens.map((token) =>
            typeof token === "number" ? (
              <Button
                key={token}
                type="button"
                variant={token === page ? "default" : "outline"}
                size="sm"
                aria-current={token === page ? "page" : undefined}
                onClick={() => onPageChange(token)}
                className={cn(
                  "min-w-8 px-unit-2 tabular-nums",
                  token === page &&
                    "border-transparent bg-yellow text-on-yellow hover:bg-yellow"
                )}
              >
                {token.toLocaleString()}
              </Button>
            ) : (
              <span
                key={token}
                className="px-unit-1 text-xs text-text-3"
                aria-hidden="true"
              >
                …
              </span>
            )
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </footer>
  );
}
