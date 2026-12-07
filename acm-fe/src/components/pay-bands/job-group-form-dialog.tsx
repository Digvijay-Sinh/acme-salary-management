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
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  jobGroupSchema,
  jobGroupsService,
  type JobGroup,
  type JobGroupFormValues,
} from "@/services/job-groups.service";

export interface JobGroupFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobGroup: JobGroup | null;
  onSaved: () => Promise<void> | void;
}

function JobGroupFormBody({
  jobGroup,
  onOpenChange,
  onSaved,
}: Omit<JobGroupFormDialogProps, "open">) {
  const isEditing = Boolean(jobGroup);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const titleId = React.useId();

  const form = useForm<JobGroupFormValues>({
    resolver: zodResolver(jobGroupSchema),
    defaultValues: {
      code: jobGroup?.code ?? "",
      name: jobGroup?.name ?? "",
      description: jobGroup?.description ?? "",
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = form;

  const onSubmit = async (values: JobGroupFormValues) => {
    setServerError(null);
    try {
      if (jobGroup) {
        await jobGroupsService.update(jobGroup.id, values);
      } else {
        await jobGroupsService.create(values);
      }
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      setServerError(
        getApiErrorMessage(
          error,
          "Unable to save job group right now. Please try again."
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
          {isEditing ? "Edit job group" : "Add job group"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Update the job group code, name, or description."
            : "Create a new job group for compensation pay bands."}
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
                  <Input placeholder="e.g. ENG" maxLength={30} {...field} />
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
                    placeholder="e.g. Engineering"
                    maxLength={120}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Optional summary of roles in this job group"
                    maxLength={2000}
                    {...field}
                    value={field.value ?? ""}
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
                  : "Create job group"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}

export function JobGroupFormDialog({
  open,
  onOpenChange,
  jobGroup,
  onSaved,
}: JobGroupFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <JobGroupFormBody
          key={jobGroup?.id ?? "new"}
          jobGroup={jobGroup}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
