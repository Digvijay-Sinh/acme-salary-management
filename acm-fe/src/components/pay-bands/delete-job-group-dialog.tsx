"use client";

import { jobGroupsService, type JobGroup } from "@/services/job-groups.service";
import { DeleteMasterDialog } from "./delete-master-dialog";

export interface DeleteJobGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobGroup: JobGroup | null;
  onDeleted: () => Promise<void> | void;
}

export function DeleteJobGroupDialog({
  open,
  onOpenChange,
  jobGroup,
  onDeleted,
}: DeleteJobGroupDialogProps) {
  if (!jobGroup) {
    return null;
  }

  return (
    <DeleteMasterDialog
      open={open}
      onOpenChange={onOpenChange}
      itemKey={jobGroup.id}
      title="Delete job group"
      itemLabel={`${jobGroup.code} — ${jobGroup.name}`}
      fallbackError="Unable to delete job group right now. Please try again."
      onConfirmDelete={() => jobGroupsService.remove(jobGroup.id)}
      onDeleted={onDeleted}
    />
  );
}
