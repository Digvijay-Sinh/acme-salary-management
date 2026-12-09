"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { InnerPanel } from "@/components/shared/bento-card";
import { Card } from "@/components/ui/card";
import {
  formatAuditChangeValue,
  formatAuditRecordTypeLabel,
  formatAuditTimestamp,
  type AuditEntitySummary,
  type AuditFilterAction,
  type AuditRecordType,
  type AuditTimelineResponse,
} from "@/services/audit-trail.service";
import { EntityTypeBadge } from "./audit-badges";

function getTimelineDotColor(action: AuditFilterAction): string {
  if (action === "DELETE") return "bg-orange";
  if (action === "SALARY_CHANGE") return "bg-green";
  return "bg-purple";
}

interface SalaryDetailSnapshot {
  basePay?: string | number | null;
  bonus?: string | number | null;
  allowances?: string | number | null;
  totalPay?: string | number | null;
  currencyCode?: string | null;
  currency?: { code?: string; name?: string } | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

function resolveSalarySnapshot(value: unknown): SalaryDetailSnapshot | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  if (Array.isArray(value)) {
    const records = value.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object"
    );
    const current =
      records.find((item) => item.isCurrent === true) ?? records[0];
    return (current as SalaryDetailSnapshot | undefined) ?? null;
  }
  return value as SalaryDetailSnapshot;
}

function CollapsibleSalaryDetail({
  label,
  value,
}: {
  label: string;
  value: unknown;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const salary = resolveSalarySnapshot(value);

  if (!salary) {
    return null;
  }

  const summary = formatAuditChangeValue(salary);
  const currencyLabel = salary.currency?.code
    ? salary.currency.name
      ? `${salary.currency.code} · ${salary.currency.name}`
      : salary.currency.code
    : salary.currencyCode ?? "—";

  const rows: Array<{ label: string; value: string }> = [
    { label: "Base salary", value: formatAuditChangeValue(salary.basePay) },
    { label: "Annual bonus", value: formatAuditChangeValue(salary.bonus) },
    { label: "Allowances", value: formatAuditChangeValue(salary.allowances) },
    { label: "Total pay", value: formatAuditChangeValue(salary.totalPay) },
    { label: "Currency", value: currencyLabel },
    { label: "Effective from", value: formatAuditChangeValue(salary.effectiveFrom) },
  ];

  if (salary.effectiveTo) {
    rows.push({
      label: "Effective to",
      value: formatAuditChangeValue(salary.effectiveTo),
    });
  }

  return (
    <div className="text-xs text-text-2 tabular-nums">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-unit-1 text-left text-xs text-text-2 hover:text-text rounded-control bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
      >
        {expanded ? (
          <ChevronDown className="size-3.5 shrink-0 text-text-3" aria-hidden="true" />
        ) : (
          <ChevronRight className="size-3.5 shrink-0 text-text-3" aria-hidden="true" />
        )}
        <span>{label}:</span>
        <span className="text-text font-medium">{summary}</span>
      </button>

      {expanded && (
        <div className="mt-unit-1 ml-unit-3 pl-unit-3 border-l border-border flex flex-col gap-unit-1">
          {rows.map((row) => (
            <div key={row.label} className="text-xs text-text-2 tabular-nums">
              {row.label}: <span className="text-text">{row.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface AuditTimelineInspectorProps {
  timeline: AuditTimelineResponse | null;
  entities: AuditEntitySummary[];
  isolatedEntityId: string | null;
  isLoading: boolean;
  onSelectEntity: (recordType: AuditRecordType, entityId: string) => void;
  onToggleIsolate: (entityId: string) => void;
}

export function AuditTimelineInspector({
  timeline,
  entities,
  isolatedEntityId,
  isLoading,
  onSelectEntity,
  onToggleIsolate,
}: AuditTimelineInspectorProps) {
  const entity = timeline?.entity;
  const events = timeline?.events ?? [];
  const isIsolated = Boolean(entity && isolatedEntityId === entity.entityId);

  const selectValue = entity ? `${entity.recordType}:${entity.entityId}` : "";

  return (
    <Card
      aria-label="Selected entity history"
      className="lg:col-span-4 min-w-0 p-unit-5 gap-unit-4"
    >
      <div className="flex items-start justify-between gap-unit-2">
        <div className="min-w-0">
          <span className="fs-2xs text-text-3">Entity history</span>
          <h2 className="text-base font-medium text-text mt-unit-1 truncate">
            {entity ? entity.entityName : "No entity selected"}
          </h2>
          {entity && (
            <div className="flex flex-wrap items-center gap-unit-2 mt-unit-1">
              <EntityTypeBadge recordType={entity.recordType} />
              <span className="text-xs text-text-2 tabular-nums truncate">
                {entity.entityId}
              </span>
            </div>
          )}
        </div>
      </div>

      <label className="flex flex-col gap-unit-1">
        <span className="fs-2xs text-text-3">Jump to any entity&apos;s history</span>
        <select
          id="inspector-entity-select"
          name="inspectorEntity"
          aria-label="Jump to any entity's history"
          value={selectValue}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) return;
            const sepIdx = val.indexOf(":");
            if (sepIdx === -1) return;
            const recType = val.slice(0, sepIdx) as AuditRecordType;
            const entId = val.slice(sepIdx + 1);
            onSelectEntity(recType, entId);
          }}
          className="h-9 w-full rounded-control border border-border-strong bg-surface-2 px-unit-3 py-unit-1 text-xs text-text bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
        >
          {entities.length === 0 && (
            <option value="">No entities available</option>
          )}
          {entities.map((ent) => (
            <option
              key={`${ent.recordType}:${ent.entityId}`}
              value={`${ent.recordType}:${ent.entityId}`}
            >
              {formatAuditRecordTypeLabel(ent.recordType)}: {ent.entityName} (
              {ent.entityId})
            </option>
          ))}
        </select>
      </label>

      {entity && (
        <div className="flex items-center justify-between gap-unit-2 pt-unit-1 border-t border-border">
          <span className="text-xs text-text-2 tabular-nums">
            {events.length}{" "}
            {events.length === 1 ? "recorded change" : "recorded changes"}
          </span>
          <button
            type="button"
            onClick={() => onToggleIsolate(entity.entityId)}
            className="text-xs text-purple-ink dark:text-purple-soft hover:underline rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
          >
            {isIsolated ? "Show all entities" : "Filter table to entity"}
          </button>
        </div>
      )}

      {events.length > 0 ? (
        <ol className={cn("flex flex-col gap-unit-3", isLoading && "opacity-60")}>
          {events.map((ev, idx) => {
            const isLast = idx === events.length - 1;
            return (
              <li
                key={ev.auditId}
                className={cn(
                  "relative pl-unit-4 border-l",
                  isLast
                    ? "border-transparent"
                    : "pb-unit-3 border-border-strong"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -left-1.5 top-1 size-2.5 rounded-pill",
                    getTimelineDotColor(ev.action)
                  )}
                />
                <InnerPanel className="p-unit-3 flex flex-col gap-unit-1">
                  <div className="flex items-center justify-between gap-unit-2">
                    <span className="text-xs font-medium text-text">
                      {ev.actionLabel}
                    </span>
                    <span className="fs-2xs text-text-3 tabular-nums">
                      {formatAuditTimestamp(ev.changedAt)}
                    </span>
                  </div>

                  {ev.changes.length > 0 ? (
                    <div className="flex flex-col gap-unit-1">
                      {ev.changes.map((chg) =>
                        chg.field === "salaryDetails" ? (
                          <CollapsibleSalaryDetail
                            key={chg.field}
                            label={chg.label}
                            value={chg.newValue ?? chg.oldValue}
                          />
                        ) : (
                          <div
                            key={chg.field}
                            className="text-xs text-text-2 tabular-nums"
                          >
                            {chg.label}:{" "}
                            <span className="text-text-3">
                              {formatAuditChangeValue(chg.oldValue)}
                            </span>{" "}
                            →{" "}
                            <span className="text-text">
                              {formatAuditChangeValue(chg.newValue)}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-text-2">Snapshot recorded</div>
                  )}

                  <div className="fs-2xs text-text-3">By {ev.actorName}</div>
                </InnerPanel>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-xs text-text-2 py-unit-4 text-center">
          Select an audit event to inspect its chronological history.
        </p>
      )}
    </Card>
  );
}
