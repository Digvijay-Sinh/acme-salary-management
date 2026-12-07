"use client";

import * as React from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type JobGroup } from "@/services/job-groups.service";
import { DeleteJobGroupDialog } from "./delete-job-group-dialog";
import { JobGroupFormDialog } from "./job-group-form-dialog";

export interface JobGroupsTabProps {
  jobGroups: JobGroup[];
  loading: boolean;
  error: string | null;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => Promise<void> | void;
}

export function JobGroupsTab({
  jobGroups,
  loading,
  error,
  searchValue,
  onSearchChange,
  onRefresh,
}: JobGroupsTabProps) {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingJobGroup, setEditingJobGroup] = React.useState<JobGroup | null>(null);
  const [deletingJobGroup, setDeletingJobGroup] = React.useState<JobGroup | null>(null);

  function handleOpenCreate() {
    setEditingJobGroup(null);
    setFormOpen(true);
  }

  function handleOpenEdit(jobGroup: JobGroup) {
    setEditingJobGroup(jobGroup);
    setFormOpen(true);
  }

  const columns: DataTableColumn<JobGroup>[] = [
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
      key: "description",
      header: "Description",
      cell: (row) => (
        <span className="text-text-2">
          {row.description ? row.description : "—"}
        </span>
      ),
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
            onClick={() => setDeletingJobGroup(row)}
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
      title="Job groups"
      description="Compensation job families and role descriptions."
      action={
        <Button type="button" size="sm" onClick={handleOpenCreate}>
          <Plus aria-hidden="true" />
          <span>Add job group</span>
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
          aria-label="Search job groups"
          placeholder="Search by code or name..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-unit-8"
        />
      </div>

      {error && <InlineAlert message={error} />}

      {loading ? (
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading job groups...
        </div>
      ) : (
        <DataTable
          data={jobGroups}
          columns={columns}
          getRowId={(row) => row.id}
          emptyMessage={
            searchValue.trim()
              ? "No job groups match your search."
              : "No job groups found. Add one to get started."
          }
        />
      )}

      <JobGroupFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        jobGroup={editingJobGroup}
        onSaved={onRefresh}
      />

      <DeleteJobGroupDialog
        open={Boolean(deletingJobGroup)}
        onOpenChange={(open) => {
          if (!open) setDeletingJobGroup(null);
        }}
        jobGroup={deletingJobGroup}
        onDeleted={onRefresh}
      />
    </BentoCard>
  );
}
