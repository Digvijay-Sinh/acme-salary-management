"use client";

import { payBandsService, type PayBand } from "@/services/pay-bands.service";
import { DeleteMasterDialog } from "./delete-master-dialog";

export interface DeletePayBandDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payBand: PayBand | null;
  onDeleted: () => Promise<void> | void;
}

export function DeletePayBandDialog({
  open,
  onOpenChange,
  payBand,
  onDeleted,
}: DeletePayBandDialogProps) {
  const label = payBand
    ? `${payBand.orgLevel.code} · ${payBand.jobGroup.name}`
    : "this pay scale";

  return (
    <DeleteMasterDialog
      open={open && Boolean(payBand)}
      onOpenChange={onOpenChange}
      itemKey={payBand?.id ?? "none"}
      title="Delete pay scale"
      itemLabel={label}
      fallbackError="Unable to delete pay scale right now."
      onConfirmDelete={async () => {
        if (!payBand) return;
        await payBandsService.remove(payBand.id);
      }}
      onDeleted={onDeleted}
    />
  );
}
