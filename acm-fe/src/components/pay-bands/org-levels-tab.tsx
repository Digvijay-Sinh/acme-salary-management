"use client";

import * as React from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type OrgLevel } from "@/services/org-levels.service";
import { DeleteOrgLevelDialog } from "./delete-org-level-dialog";
import { OrgLevelFormDialog } from "./org-level-form-dialog";

export interface OrgLevelsTabProps {
  orgLevels: OrgLevel[];
  loading: boolean;
  error: string | null;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => Promise<void> | void;
}

export function OrgLevelsTab({
  orgLevels,
  loading,
  error,
  searchValue,
  onSearchChange,
  onRefresh,
}: OrgLevelsTabProps) {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingOrgLevel, setEditingOrgLevel] = React.useState<OrgLevel | null>(null);
  const [deletingOrgLevel, setDeletingOrgLevel] = React.useState<OrgLevel | null>(null);

  function handleOpenCreate() {
    setEditingOrgLevel(null);
    setFormOpen(true);
  }

  function handleOpenEdit(orgLevel: OrgLevel) {
    setEditingOrgLevel(orgLevel);
    setFormOpen(true);
  }

  const columns: DataTableColumn<OrgLevel>[] = [
    {
      key: "rankOrder",
      header: "Rank",
      className: "w-20",
      cell: (row) => (
        <span className="font-medium tabular-nums text-text-2">
          {row.rankOrder}
        </span>
      ),
    },
    {
      key: "code",
      header: "Code",
      className: "w-32",
      cell: (row) => (
        <span className="inline-flex items-center rounded-pill border border-border-subtle bg-surface-2 px-unit-2 py-0.5 text-xs font-medium text-text">
          {row.code}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      cell: (row) => <span className="font-medium text-text">{row.name}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "w-36",
      cell: (row) => (
        <div className="inline-flex items-center justify-end gap-unit-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Edit ${row.code}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Delete ${row.code}`}
            onClick={() => setDeletingOrgLevel(row)}
            className="text-orange-ink hover:bg-orange/14 hover:text-orange-ink dark:text-orange"
          >
            <Trash2 aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <BentoCard
      title="Org levels"
      description="Define career tracks and rank ordering for compensation bands."
      action={
        <Button type="button" size="sm" onClick={handleOpenCreate}>
          <Plus aria-hidden="true" />
          <span>Add org level</span>
        </Button>
      }
      contentClassName="flex flex-col gap-unit-4"
    >
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-unit-3 size-4 -translate-y-1/2 text-text-3"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search org levels"
          placeholder="Search by code or name..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-unit-8"
        />
      </div>

      {error && <InlineAlert message={error} />}

      {loading ? (
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading org levels...
        </div>
      ) : (
        <DataTable
          data={orgLevels}
          columns={columns}
          getRowId={(row) => row.id}
          emptyMessage={
            searchValue.trim()
              ? "No org levels match your search."
              : "No org levels found. Add one to get started."
          }
        />
      )}

      <OrgLevelFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        orgLevel={editingOrgLevel}
        onSaved={onRefresh}
      />

      <DeleteOrgLevelDialog
        open={Boolean(deletingOrgLevel)}
        onOpenChange={(open) => {
          if (!open) setDeletingOrgLevel(null);
        }}
        orgLevel={deletingOrgLevel}
        onDeleted={onRefresh}
      />
    </BentoCard>
  );
}
