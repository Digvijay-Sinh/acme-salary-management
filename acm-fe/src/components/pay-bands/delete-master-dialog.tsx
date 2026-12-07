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

export interface DeleteMasterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemKey: string;
  title: string;
  itemLabel: string;
  fallbackError: string;
  onConfirmDelete: () => Promise<void>;
  onDeleted: () => Promise<void> | void;
}

function DeleteMasterBody({
  title,
  itemLabel,
  fallbackError,
  onConfirmDelete,
  onOpenChange,
  onDeleted,
}: Omit<DeleteMasterDialogProps, "open" | "itemKey">) {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const titleId = React.useId();

  async function handleConfirmDelete() {
    setErrorMessage(null);
    setIsDeleting(true);

    try {
      await onConfirmDelete();
      await onDeleted();
      onOpenChange(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, fallbackError));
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
        <DialogTitle id={titleId}>{title}</DialogTitle>
        <DialogDescription>
          Are you sure you want to delete{" "}
          <strong className="font-medium text-text">{itemLabel}</strong>? This
          action cannot be undone.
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

export function DeleteMasterDialog({
  open,
  onOpenChange,
  itemKey,
  title,
  itemLabel,
  fallbackError,
  onConfirmDelete,
  onDeleted,
}: DeleteMasterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DeleteMasterBody
          key={itemKey}
          title={title}
          itemLabel={itemLabel}
          fallbackError={fallbackError}
          onConfirmDelete={onConfirmDelete}
          onOpenChange={onOpenChange}
          onDeleted={onDeleted}
        />
      )}
    </Dialog>
  );
}
