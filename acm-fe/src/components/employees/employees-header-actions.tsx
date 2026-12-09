"use client";

import Link from "next/link";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  Table2,
  UserPlus,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ExportEmployeesScope } from "@/services/employees.service";

export interface EmployeesHeaderActionsProps {
  exportingScope: ExportEmployeesScope | null;
  onOpenImport: () => void;
  onExport: (scope: ExportEmployeesScope) => void;
}

export function EmployeesHeaderActions({
  exportingScope,
  onOpenImport,
  onExport,
}: EmployeesHeaderActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-unit-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onOpenImport}
      >
        <FileSpreadsheet aria-hidden="true" />
        <span>Bulk import Excel</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={exportingScope !== null}
        onClick={() => onExport("filtered")}
      >
        {exportingScope === "filtered" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Download aria-hidden="true" />
        )}
        <span>Export filtered</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={exportingScope !== null}
        onClick={() => onExport("all")}
      >
        {exportingScope === "all" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Table2 aria-hidden="true" />
        )}
        <span>Export all</span>
      </Button>
      <Link
        href="/employees/new"
        className={buttonVariants({ variant: "default", size: "sm" })}
      >
        <UserPlus aria-hidden="true" />
        <span>Add employee</span>
      </Link>
    </div>
  );
}
