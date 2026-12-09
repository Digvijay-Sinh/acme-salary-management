"use client";

import * as React from "react";
import { cn } from "cn";
import {
  Briefcase,
  Building2,
  Coins,
  Globe,
  Layers,
  Search,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type {
  AuditActor,
  AuditDaysFilter,
  AuditFilterAction,
  AuditRecordType,
  AuditSortBy,
  AuditSortOrder,
  AuditTrailQuery,
} from "@/services/audit-trail.service";

interface EntityTabOption {
  value: "all" | AuditRecordType;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

const ENTITY_TABS: readonly EntityTabOption[] = [
  { value: "all", label: "All entities" },
  { value: "Employee", label: "Employee", icon: User },
  { value: "OrgLevelPayBand", label: "Pay scale", icon: SlidersHorizontal },
  { value: "JobGroup", label: "Job group", icon: Briefcase },
  { value: "OrgLevel", label: "Org level", icon: Layers },
  { value: "Location", label: "Location", icon: Globe },
  { value: "Department", label: "Department", icon: Building2 },
  { value: "Currency", label: "Currency", icon: Coins },
];

type SortOptionValue = "newest" | "oldest" | "entity" | "action";

function toSortOptionValue(sortBy: AuditSortBy, sortOrder: AuditSortOrder): SortOptionValue {
  if (sortBy === "entity") return "entity";
  if (sortBy === "action") return "action";
  return sortOrder === "asc" ? "oldest" : "newest";
}

function fromSortOptionValue(value: SortOptionValue): {
  sortBy: AuditSortBy;
  sortOrder: AuditSortOrder;
} {
  switch (value) {
    case "oldest":
      return { sortBy: "changedAt", sortOrder: "asc" };
    case "entity":
      return { sortBy: "entity", sortOrder: "asc" };
    case "action":
      return { sortBy: "action", sortOrder: "asc" };
    default:
      return { sortBy: "changedAt", sortOrder: "desc" };
  }
}

const SELECT_CLASS_NAME =
  "h-9 w-full rounded-control border border-border-strong bg-surface-2 px-unit-3 py-unit-1 text-xs text-text bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2";

export interface AuditFilterToolbarProps {
  query: AuditTrailQuery;
  searchInput: string;
  actors: AuditActor[];
  exportMessage: string | null;
  onSearchChange: (value: string) => void;
  onRecordTypeChange: (recordType: "all" | AuditRecordType) => void;
  onActionChange: (action: "all" | AuditFilterAction) => void;
  onActorChange: (changedBy: string) => void;
  onDaysChange: (days: AuditDaysFilter) => void;
  onCustomDateChange: (from: string, to: string) => void;
  onSortChange: (sortBy: AuditSortBy, sortOrder: AuditSortOrder) => void;
  onReset: () => void;
}

export function AuditFilterToolbar({
  query,
  searchInput,
  actors,
  exportMessage,
  onSearchChange,
  onRecordTypeChange,
  onActionChange,
  onActorChange,
  onDaysChange,
  onCustomDateChange,
  onSortChange,
  onReset,
}: AuditFilterToolbarProps) {
  const sortValue = toSortOptionValue(query.sortBy, query.sortOrder);

  return (
    <Card
      aria-label="Search, filter, and sort audit history"
      className="p-unit-4 gap-unit-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-unit-3">
        <div
          role="tablist"
          aria-label="Filter by entity type"
          className="flex flex-wrap items-center gap-unit-2"
        >
          {ENTITY_TABS.map((tab) => {
            const active = query.recordType === tab.value;
            const Icon = tab.icon;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onRecordTypeChange(tab.value)}
                className={cn(
                  "inline-flex items-center gap-unit-2 px-unit-3 py-unit-1 rounded-pill text-xs font-medium whitespace-nowrap bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2",
                  active
                    ? "bg-yellow text-on-yellow"
                    : "bg-surface-2 text-text-2 border border-border-strong hover:bg-surface-3 hover:text-text"
                )}
              >
                {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {exportMessage && (
          <span role="status" className="text-xs text-green-ink dark:text-green">
            {exportMessage}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-unit-3 items-center">
        <label className="relative lg:col-span-4 flex items-center">
          <span className="sr-only">Search audit trail</span>
          <Search
            className="size-4 text-text-3 absolute left-unit-3 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            id="audit-search"
            name="search"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search entity, ID, field, old/new value, or actor..."
            className="pl-unit-8 h-9 text-xs bg-surface-2 border-border-strong"
          />
        </label>

        <div className="lg:col-span-2">
          <select
            id="filter-action"
            name="action"
            aria-label="Filter by action"
            value={query.action}
            onChange={(e) => onActionChange(e.target.value as "all" | AuditFilterAction)}
            className={SELECT_CLASS_NAME}
          >
            <option value="all">All actions</option>
            <option value="SALARY_CHANGE">Salary change</option>
            <option value="UPDATE">Updated</option>
            <option value="CREATE">Created</option>
            <option value="IMPORT">Bulk import</option>
            <option value="DELETE">Marked as left</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            id="filter-actor"
            name="changedBy"
            aria-label="Filter by actor"
            value={query.changedBy}
            onChange={(e) => onActorChange(e.target.value)}
            className={SELECT_CLASS_NAME}
          >
            <option value="all">All actors</option>
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            id="filter-date"
            name="days"
            aria-label="Filter by time range"
            value={query.days}
            onChange={(e) => onDaysChange(e.target.value as AuditDaysFilter)}
            className={SELECT_CLASS_NAME}
          >
            <option value="all">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="custom">Custom range</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex items-center gap-unit-2">
          <select
            id="sort-order"
            name="sort"
            aria-label="Sort audit events"
            value={sortValue}
            onChange={(e) => {
              const { sortBy, sortOrder } = fromSortOptionValue(
                e.target.value as SortOptionValue
              );
              onSortChange(sortBy, sortOrder);
            }}
            className={cn(SELECT_CLASS_NAME, "flex-1 min-w-0")}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="entity">Entity (A–Z)</option>
            <option value="action">Action type</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Reset all filters"
            onClick={onReset}
            className="h-9 bg-surface-2 text-text-2 hover:text-text"
          >
            Reset
          </Button>
        </div>
      </div>

      {query.days === "custom" && (
        <div className="flex flex-wrap items-center gap-unit-3 pt-unit-1">
          <label className="flex items-center gap-unit-2 text-xs text-text-2">
            <span>From</span>
            <Input
              type="date"
              aria-label="From date"
              value={query.from}
              onChange={(e) => onCustomDateChange(e.target.value, query.to)}
              className="h-9 w-auto text-xs bg-surface-2 border-border-strong"
            />
          </label>
          <label className="flex items-center gap-unit-2 text-xs text-text-2">
            <span>To</span>
            <Input
              type="date"
              aria-label="To date"
              value={query.to}
              onChange={(e) => onCustomDateChange(query.from, e.target.value)}
              className="h-9 w-auto text-xs bg-surface-2 border-border-strong"
            />
          </label>
        </div>
      )}
    </Card>
  );
}
