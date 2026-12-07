"use client";

import { locationsService, type Location } from "@/services/locations.service";
import { DeleteMasterDialog } from "./delete-master-dialog";

export interface DeleteLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: Location | null;
  onDeleted: () => Promise<void> | void;
}

export function DeleteLocationDialog({
  open,
  onOpenChange,
  location,
  onDeleted,
}: DeleteLocationDialogProps) {
  if (!location) {
    return null;
  }

  return (
    <DeleteMasterDialog
      open={open}
      onOpenChange={onOpenChange}
      itemKey={location.id}
      title="Delete location"
      itemLabel={`${location.country} (${location.currencyCode})`}
      fallbackError="Unable to delete location right now. Please try again."
      onConfirmDelete={() => locationsService.remove(location.id)}
      onDeleted={onDeleted}
    />
  );
}
