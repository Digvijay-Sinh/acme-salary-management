"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  orgLevelSchema,
  orgLevelsService,
  type OrgLevel,
  type OrgLevelFormValues,
} from "@/services/org-levels.service";

export interface OrgLevelFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgLevel: OrgLevel | null;
  onSaved: () => Promise<void> | void;
}

function OrgLevelFormBody({
  orgLevel,
  onOpenChange,
  onSaved,
}: Omit<OrgLevelFormDialogProps, "open">) {
  const isEditing = Boolean(orgLevel);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const titleId = React.useId();

  const form = useForm<OrgLevelFormValues>({
    resolver: zodResolver(orgLevelSchema),
    defaultValues: {
      code: orgLevel?.code ?? "",
      name: orgLevel?.name ?? "",
      rankOrder: orgLevel?.rankOrder ?? 1,
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = form;

  const onSubmit = async (values: OrgLevelFormValues) => {
    setServerError(null);
    try {
      if (orgLevel) {
        await orgLevelsService.update(orgLevel.id, values);
      } else {
        await orgLevelsService.create(values);
      }
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      setServerError(
        getApiErrorMessage(
          error,
          "Unable to save org level right now. Please try again."
        )
      );
    }
  };

  return (
    <DialogContent
      aria-labelledby={titleId}
      onClose={() => onOpenChange(false)}
    >
      <DialogHeader>
        <DialogTitle id={titleId}>
          {isEditing ? "Edit org level" : "Add org level"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Update the org level code, title, or rank order."
            : "Create a new organizational level for compensation bands."}
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-unit-4"
        >
          {serverError && <InlineAlert message={serverError} />}

          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Code</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. IC4" maxLength={20} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. Senior Engineer"
                    maxLength={100}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="rankOrder"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Rank order</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(e) => {
                      const raw = e.target.value;
                      field.onChange(raw === "" ? Number.NaN : Number(raw));
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Create org level"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}

export function OrgLevelFormDialog({
  open,
  onOpenChange,
  orgLevel,
  onSaved,
}: OrgLevelFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <OrgLevelFormBody
          key={orgLevel?.id ?? "new"}
          orgLevel={orgLevel}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
