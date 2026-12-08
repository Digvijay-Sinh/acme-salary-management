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
import { ApiError } from "@/lib/api-client";
import { employeesService, type Employee } from "@/services/employees.service";

export interface MarkLeftDialogProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkedAsLeft: (updated: Employee) => void;
}

export function MarkLeftDialog({
  employee,
  open,
  onOpenChange,
  onMarkedAsLeft,
}: MarkLeftDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setErrorMessage(null);
    onOpenChange(nextOpen);
  }

  async function handleConfirm() {
    if (!employee) {
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await employeesService.markAsLeft(employee.id);
      onMarkedAsLeft(updated);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to mark employee as left. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark employee as left?</DialogTitle>
          <DialogDescription>
            {employee ? (
              <>
                This marks <strong>{employee.fullName}</strong> (
                <span className="tabular-nums">{employee.employeeCode}</span>) as
                left and hides them from active payroll. All salary history and
                audit records are preserved.
              </>
            ) : (
              "This hides the employee from active payroll. All salary history and audit records are preserved."
            )}
          </DialogDescription>
        </DialogHeader>

        {errorMessage && <InlineAlert message={errorMessage} />}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Updating..." : "Mark as left"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
