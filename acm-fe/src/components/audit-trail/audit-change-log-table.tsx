"use client";

import * as React from "react";
import { cn } from "cn";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatAuditChangeValue,
  formatAuditTimestamp,
  type AuditRecordType,
  type AuditTrailItem,
  type AuditTrailPagination,
} from "@/services/audit-trail.service";
import { AuditActionBadge, EntityTypeBadge } from "./audit-badges";

export interface AuditChangeLogTableProps {
  items: AuditTrailItem[];
  pagination: AuditTrailPagination;
  selectedEntityId: string | null;
  isLoading: boolean;
  onSelectEntity: (recordType: AuditRecordType, entityId: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
}

export function AuditChangeLogTable({
  items,
  pagination,
  selectedEntityId,
  isLoading,
  onSelectEntity,
  onPageChange,
  onResetFilters,
}: AuditChangeLogTableProps) {
  const { page, pageSize, total, totalPages } = pagination;
  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, (page - 1) * pageSize + items.length);

  return (
    <Card className="lg:col-span-8 min-w-0 p-unit-5 gap-unit-4">
      <header className="flex flex-wrap items-center justify-between gap-unit-2">
        <div>
          <h2 className="text-base font-medium text-text">Change log</h2>
          <p className="text-xs text-text-2">
            Select any row to inspect that entity&apos;s complete history timeline
          </p>
        </div>
        <span className="text-xs text-text-2 tabular-nums">
          {total === 0
            ? "0 events"
            : `Showing ${startIdx}–${endIdx} of ${total.toLocaleString()} events`}
        </span>
      </header>

      {items.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th
                    scope="col"
                    className="py-unit-2 pr-unit-2 text-xs text-text-2 font-normal whitespace-nowrap"
                  >
                    Timestamp
                  </th>
                  <th
                    scope="col"
                    className="py-unit-2 px-unit-2 text-xs text-text-2 font-normal"
                  >
                    Entity
                  </th>
                  <th
                    scope="col"
                    className="py-unit-2 px-unit-2 text-xs text-text-2 font-normal whitespace-nowrap"
                  >
                    Action
                  </th>
                  <th
                    scope="col"
                    className="py-unit-2 px-unit-2 text-xs text-text-2 font-normal"
                  >
                    What changed
                  </th>
                  <th
                    scope="col"
                    className="py-unit-2 pl-unit-2 text-right text-xs text-text-2 font-normal whitespace-nowrap"
                  >
                    Changed by
                  </th>
                </tr>
              </thead>
              <tbody
                className={cn(
                  "divide-y divide-border",
                  isLoading && "opacity-60"
                )}
              >
                {items.map((item) => {
                  const isSelected = item.entityId === selectedEntityId;
                  const primaryChange = item.changes[0];
                  const extraChanges = Math.max(0, item.changes.length - 1);

                  return (
                    <tr
                      key={item.auditId}
                      tabIndex={0}
                      aria-label={`Inspect history for ${item.entityName}`}
                      aria-selected={isSelected}
                      onClick={() => onSelectEntity(item.recordType, item.entityId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectEntity(item.recordType, item.entityId);
                        }
                      }}
                      className={cn(
                        "cursor-pointer bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2",
                        isSelected ? "bg-surface-2" : "hover:bg-surface-2"
                      )}
                    >
                      <td className="py-unit-3 pr-unit-2 text-xs text-text-3 tabular-nums whitespace-nowrap align-top">
                        {formatAuditTimestamp(item.changedAt)}
                      </td>
                      <td className="py-unit-3 px-unit-2 align-top max-w-48">
                        <div className="flex flex-col gap-unit-1 min-w-0">
                          <div className="flex items-center gap-unit-2 flex-wrap">
                            <span className="text-sm text-text truncate">
                              {item.entityName}
                            </span>
                            <EntityTypeBadge recordType={item.recordType} />
                          </div>
                          <span
                            title={item.entityId}
                            className="fs-2xs text-text-3 tabular-nums truncate"
                          >
                            {item.entityId}
                          </span>
                        </div>
                      </td>
                      <td className="py-unit-3 px-unit-2 whitespace-nowrap align-top">
                        <AuditActionBadge
                          action={item.action}
                          label={item.actionLabel}
                        />
                      </td>
                      <td className="py-unit-3 px-unit-2 text-xs text-text-2 tabular-nums align-top break-words">
                        {primaryChange ? (
                          <div className="flex flex-wrap items-center gap-unit-2">
                            <span className="break-words">
                              <span className="text-text">
                                {primaryChange.label}:
                              </span>{" "}
                              {formatAuditChangeValue(primaryChange.oldValue)} →{" "}
                              <span className="text-text">
                                {formatAuditChangeValue(primaryChange.newValue)}
                              </span>
                            </span>
                            {extraChanges > 0 && (
                              <span className="fs-2xs text-text-3 whitespace-nowrap">
                                +{extraChanges} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span>Snapshot recorded</span>
                        )}
                      </td>
                      <td className="py-unit-3 pl-unit-2 text-right text-xs text-text-2 whitespace-nowrap align-top">
                        {item.actorName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-unit-3 pt-unit-2 border-t border-border">
            <span className="text-xs text-text-2 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-unit-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => onPageChange(page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => onPageChange(page + 1)}
              >
                Next
              </Button>
            </div>
          </footer>
        </>
      ) : (
        <div className="py-unit-8 flex flex-col items-center justify-center gap-unit-3 text-center">
          <span className="size-10 rounded-pill bg-surface-2 text-text-3 flex items-center justify-center">
            <History className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-text">
              No audit events match your filters
            </p>
            <p className="text-xs text-text-2 mt-unit-1">
              Try clearing the search query or switching back to all entities.
            </p>
          </div>
          <Button type="button" size="sm" onClick={onResetFilters}>
            Reset filters
          </Button>
        </div>
      )}
    </Card>
  );
}
