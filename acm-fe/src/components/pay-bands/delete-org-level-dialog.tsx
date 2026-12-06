"use client";

import * as React from "react";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api-client";
import { orgLevelsService, type OrgLevel } from "@/services/org-levels.service";

export interface DeleteOrgLevelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgLevel: OrgLevel | null;
  onDeleted: () => Promise<void> | void;
}

function DeleteOrgLevelBody({
  orgLevel,
  onOpenChange,
  onDeleted,
}: {
  orgLevel: OrgLevel;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => Promise<void> | void;
}) {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const titleId = React.useId();

  async function handleConfirmDelete() {
    setErrorMessage(null);
    setIsDeleting(true);

    try {
      await orgLevelsService.remove(orgLevel.id);
      await onDeleted();
      onOpenChange(false);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to delete org level right now. Please try again."
        )
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <DialogContent
      aria-labelledby={titleId}
      onClose={() => onOpenChange(false)}
    >
      <DialogHeader>
        <DialogTitle id={titleId}>Delete org level</DialogTitle>
        <DialogDescription>
          Are you sure you want to delete{" "}
          <strong className="font-medium text-text">
            {orgLevel.code} — {orgLevel.name}
          </strong>
          ? This action cannot be undone.
        </DialogDescription>
      </DialogHeader>

      {errorMessage && <InlineAlert message={errorMessage} />}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isDeleting}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={handleConfirmDelete}
          disabled={isDeleting}
        >
          {isDeleting ? "Deleting..." : "Confirm delete"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export function DeleteOrgLevelDialog({
  open,
  onOpenChange,
  orgLevel,
  onDeleted,
}: DeleteOrgLevelDialogProps) {
  if (!orgLevel) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DeleteOrgLevelBody
          key={orgLevel.id}
          orgLevel={orgLevel}
          onOpenChange={onOpenChange}
          onDeleted={onDeleted}
        />
      )}
    </Dialog>
  );
}
