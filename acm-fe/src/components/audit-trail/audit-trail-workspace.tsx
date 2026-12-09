"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Download, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  auditTrailService,
  buildAuditCsv,
  DEFAULT_AUDIT_TRAIL_QUERY,
  parseAuditTrailQueryFromSearchParams,
  type AuditDaysFilter,
  type AuditFilterAction,
  type AuditRecordType,
  type AuditSortBy,
  type AuditSortOrder,
  type AuditTrailQuery,
} from "@/services/audit-trail.service";
import { AuditChangeLogTable } from "./audit-change-log-table";
import { AuditFilterToolbar } from "./audit-filter-toolbar";
import { AuditSummaryStrip } from "./audit-summary-strip";
import { AuditTimelineInspector } from "./audit-timeline-inspector";
import { useAuditTrail } from "./use-audit-trail";

export interface AuditTrailWorkspaceProps {
  initialQuery?: AuditTrailQuery;
}

export function AuditTrailWorkspace({ initialQuery }: AuditTrailWorkspaceProps) {
  const searchParams = useSearchParams();

  const resolvedInitialQuery = React.useMemo(
    () =>
      initialQuery ??
      parseAuditTrailQueryFromSearchParams(
        searchParams ?? new URLSearchParams()
      ),
    [initialQuery, searchParams]
  );

  const {
    query,
    listData,
    actors,
    entities,
    selectedTarget,
    timeline,
    isLoadingList,
    isLoadingTimeline,
    errorMessage,
    fetchList,
    selectEntity,
  } = useAuditTrail(resolvedInitialQuery);

  const [searchInput, setSearchInput] = React.useState(resolvedInitialQuery.search);
  const [exportMessage, setExportMessage] = React.useState<string | null>(null);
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
      void fetchList({ ...query, search: trimmed, page: 1 });
    }, 250);
  }

  function handleRecordTypeChange(recordType: "all" | AuditRecordType) {
    void fetchList({ ...query, recordType, entityId: null, page: 1 });
  }

  function handleActionChange(action: "all" | AuditFilterAction) {
    void fetchList({ ...query, action, page: 1 });
  }

  function handleActorChange(changedBy: string) {
    void fetchList({ ...query, changedBy, page: 1 });
  }

  function handleDaysChange(days: AuditDaysFilter) {
    void fetchList({
      ...query,
      days,
      from: days === "custom" ? query.from : "",
      to: days === "custom" ? query.to : "",
      page: 1,
    });
  }

  function handleCustomDateChange(from: string, to: string) {
    void fetchList({ ...query, days: "custom", from, to, page: 1 });
  }

  function handleSortChange(sortBy: AuditSortBy, sortOrder: AuditSortOrder) {
    void fetchList({ ...query, sortBy, sortOrder, page: 1 });
  }

  function handleResetFilters() {
    setSearchInput("");
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    void fetchList(DEFAULT_AUDIT_TRAIL_QUERY);
  }

  function handleToggleIsolate(entityId: string) {
    const isCurrentlyIsolated = query.entityId === entityId;
    const nextEntityId = isCurrentlyIsolated ? null : entityId;
    const nextRecordType =
      !isCurrentlyIsolated && timeline?.entity.entityId === entityId
        ? timeline.entity.recordType
        : query.recordType;
    void fetchList({
      ...query,
      recordType: nextRecordType,
      entityId: nextEntityId,
      page: 1,
    });
  }

  async function handleExportCsv() {
    const exportItems =
      listData.pagination.total > listData.items.length
        ? (
            await auditTrailService.list({
              ...query,
              page: 1,
              pageSize: Math.min(100, listData.pagination.total),
            })
          ).items
        : listData.items;

    const csv = buildAuditCsv(exportItems);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `acme-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMessage(
      `Exported ${exportItems.length} filtered audit ${
        exportItems.length === 1 ? "event" : "events"
      } to CSV.`
    );
  }

  return (
    <div className="flex flex-col gap-unit-4">
      <div className="flex flex-wrap items-end justify-between gap-unit-3 px-unit-1">
        <div>
          <h1 className="text-lg font-medium text-text">Audit trail</h1>
          <p className="text-xs text-text-2 mt-unit-1 text-balance">
            Every change across employees, pay scales, job groups, org levels,
            and locations is recorded and traceable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-unit-2">
          {query.entityId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void fetchList({ ...query, entityId: null, page: 1 })}
              className="bg-surface border-border-strong"
            >
              <FilterX className="size-3.5" aria-hidden="true" />
              <span>Entity: {query.entityId} (Clear)</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleExportCsv()}
            disabled={listData.items.length === 0}
            className="bg-surface border-border-strong"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export audit log</span>
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-inner border border-orange/30 bg-orange/14 px-unit-4 py-unit-3 text-xs text-orange-ink dark:text-orange-soft"
        >
          {errorMessage}
        </div>
      )}

      <AuditSummaryStrip summary={listData.summary} />

      <AuditFilterToolbar
        query={query}
        searchInput={searchInput}
        actors={actors}
        exportMessage={exportMessage}
        onSearchChange={handleSearchChange}
        onRecordTypeChange={handleRecordTypeChange}
        onActionChange={handleActionChange}
        onActorChange={handleActorChange}
        onDaysChange={handleDaysChange}
        onCustomDateChange={handleCustomDateChange}
        onSortChange={handleSortChange}
        onReset={handleResetFilters}
      />

      <section
        aria-label="Audit trail log and entity history inspector"
        className="grid grid-cols-1 lg:grid-cols-12 gap-unit-4 items-start"
      >
        <AuditChangeLogTable
          items={listData.items}
          pagination={listData.pagination}
          selectedEntityId={selectedTarget?.entityId ?? null}
          isLoading={isLoadingList}
          onSelectEntity={selectEntity}
          onPageChange={(page) => void fetchList({ ...query, page })}
          onResetFilters={handleResetFilters}
        />

        <AuditTimelineInspector
          timeline={timeline}
          entities={entities}
          isolatedEntityId={query.entityId}
          isLoading={isLoadingTimeline}
          onSelectEntity={selectEntity}
          onToggleIsolate={handleToggleIsolate}
        />
      </section>
    </div>
  );
}
