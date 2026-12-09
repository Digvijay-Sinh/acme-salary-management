"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable } from "@/components/shared/data-table";
import { getApiErrorMessage } from "@/lib/api-client";
import type { Department } from "@/services/departments.service";
import {
  DEFAULT_DIRECTORY_QUERY,
  employeeExcelService,
  parseDirectoryQueryFromSearchParams,
  triggerBlobDownload,
  type Employee,
  type EmployeeDirectoryQuery,
  type EmployeeDirectoryResponse,
  type EmployeeSortBy,
  type ExportEmployeesScope,
} from "@/services/employees.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";
import { BulkImportModal } from "./bulk-import-modal";
import { EmployeesEmptyState } from "./employees-empty-state";
import { EmployeesFilterBar } from "./employees-filter-bar";
import { EmployeesHeaderActions } from "./employees-header-actions";
import { EmployeesPaginationFooter } from "./employees-pagination-footer";
import { buildEmployeeColumns } from "./employees-table-columns";
import { MarkLeftDialog } from "./mark-left-dialog";
import {
  buildFallbackDirectoryData,
  useEmployeeDirectory,
} from "./use-employee-directory";

export interface EmployeesListWorkspaceProps {
  initialData?: EmployeeDirectoryResponse;
  initialQuery?: EmployeeDirectoryQuery;
  initialEmployees?: Employee[];
  countries?: Location[];
  departments?: Department[];
  orgLevels?: OrgLevel[];
}

export function EmployeesListWorkspace({
  initialData,
  initialQuery,
  initialEmployees = [],
  countries = [],
  departments = [],
  orgLevels = [],
}: EmployeesListWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const resolvedInitialQuery = React.useMemo(
    () =>
      initialQuery ??
      parseDirectoryQueryFromSearchParams(
        searchParams ?? new URLSearchParams()
      ),
    [initialQuery, searchParams]
  );

  const resolvedInitialData = React.useMemo(
    () => initialData ?? buildFallbackDirectoryData(initialEmployees),
    [initialData, initialEmployees]
  );

  const { query, directory, setDirectory, isLoading, errorMessage, runQuery } =
    useEmployeeDirectory(resolvedInitialData, resolvedInitialQuery);

  const [searchInput, setSearchInput] = React.useState(
    resolvedInitialQuery.search
  );
  const [markLeftTarget, setMarkLeftTarget] = React.useState<Employee | null>(
    null
  );
  const [isImportOpen, setIsImportOpen] = React.useState(false);
  const [exportingScope, setExportingScope] =
    React.useState<ExportEmployeesScope | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [importBanner, setImportBanner] = React.useState<string | null>(null);
  const searchTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  function handleSearchChange(nextValue: string) {
    setSearchInput(nextValue);
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    const trimmed = nextValue.trim();
    searchTimerRef.current = window.setTimeout(() => {
      void runQuery({ ...query, search: trimmed, page: 1 });
    }, 250);
  }

  const handleSort = React.useCallback(
    (column: EmployeeSortBy) => {
      const nextOrder =
        query.sortBy === column
          ? query.sortOrder === "asc"
            ? "desc"
            : "asc"
          : "asc";
      void runQuery({ ...query, sortBy: column, sortOrder: nextOrder, page: 1 });
    },
    [query, runQuery]
  );

  function handleClearFilters() {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    setSearchInput("");
    void runQuery({ ...DEFAULT_DIRECTORY_QUERY });
  }

  async function handleExport(scope: ExportEmployeesScope) {
    setActionError(null);
    setExportingScope(scope);
    try {
      const { blob, filename } = await employeeExcelService.exportExcel(
        scope,
        query
      );
      triggerBlobDownload(blob, filename);
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Unable to export employees to Excel.")
      );
    } finally {
      setExportingScope(null);
    }
  }

  const columns = buildEmployeeColumns({
    query,
    onSort: handleSort,
    onMarkLeft: setMarkLeftTarget,
  });

  const { employees, pagination, summary } = directory;
  const hasActiveFilters = Boolean(
    query.search ||
      query.country ||
      query.department ||
      query.level ||
      query.band ||
      query.status !== "active"
  );

  return (
    <div className="flex flex-col gap-unit-4">
      <div className="flex flex-wrap items-end justify-between gap-unit-3 px-unit-1">
        <div className="flex flex-col gap-unit-1">
          <h1 className="fs-lg text-text">Employees</h1>
          <p className="text-xs text-text-2 tabular-nums">
            {summary.activeCount.toLocaleString()} active people across{" "}
            {countries.length || 1} countr
            {countries.length === 1 ? "y" : "ies"} ·{" "}
            {summary.leftCount.toLocaleString()} marked as left (history
            preserved)
          </p>
        </div>
        <EmployeesHeaderActions
          exportingScope={exportingScope}
          onOpenImport={() => {
            setActionError(null);
            setIsImportOpen(true);
          }}
          onExport={(scope) => void handleExport(scope)}
        />
      </div>

      {importBanner && (
        <div
          role="status"
          className="rounded-control border border-green/30 bg-green/14 px-unit-3 py-unit-2 text-xs text-green-ink dark:text-green tabular-nums"
        >
          {importBanner}
        </div>
      )}

      <EmployeesFilterBar
        query={query}
        searchValue={searchInput}
        countries={countries}
        departments={departments}
        orgLevels={orgLevels}
        bandCounts={summary.bandCounts}
        onSearchChange={handleSearchChange}
        onCountryChange={(country) =>
          void runQuery({ ...query, country, page: 1 })
        }
        onDepartmentChange={(department) =>
          void runQuery({ ...query, department, page: 1 })
        }
        onLevelChange={(level) => void runQuery({ ...query, level, page: 1 })}
        onStatusChange={(status) => void runQuery({ ...query, status, page: 1 })}
        onBandChange={(band) => void runQuery({ ...query, band, page: 1 })}
        onClearFilters={handleClearFilters}
      />

      <BentoCard contentClassName="flex flex-col gap-unit-4">
        {(errorMessage || actionError) && (
          <div
            role="alert"
            className="rounded-control border border-orange/30 bg-orange/14 px-unit-3 py-unit-2 text-xs text-orange-ink dark:text-orange"
          >
            {actionError ?? errorMessage}
          </div>
        )}

        {employees.length === 0 ? (
          <EmployeesEmptyState
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />
        ) : (
          <div className={isLoading ? "opacity-60 bento-transition" : undefined}>
            <DataTable
              columns={columns}
              data={employees}
              getRowId={(row) => row.id}
            />
          </div>
        )}

        <EmployeesPaginationFooter
          pagination={pagination}
          statusFilter={query.status}
          onPageChange={(page) => void runQuery({ ...query, page })}
          onPageSizeChange={(pageSize) =>
            void runQuery({ ...query, pageSize, page: 1 })
          }
        />
      </BentoCard>

      <MarkLeftDialog
        employee={markLeftTarget}
        open={Boolean(markLeftTarget)}
        onOpenChange={(open) => {
          if (!open) setMarkLeftTarget(null);
        }}
        onMarkedAsLeft={(updated) => {
          setDirectory((prev) => ({
            ...prev,
            employees: prev.employees.map((emp) =>
              emp.id === updated.id ? updated : emp
            ),
            summary: {
              ...prev.summary,
              activeCount: Math.max(0, prev.summary.activeCount - 1),
              leftCount: prev.summary.leftCount + 1,
            },
          }));
          router.refresh();
        }}
      />

      <BulkImportModal
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImportSuccess={(count) => {
          setImportBanner(
            `${count} ${count === 1 ? "employee" : "employees"} imported successfully.`
          );
          void runQuery({ ...query, page: 1 });
          router.refresh();
        }}
      />
    </div>
  );
}
