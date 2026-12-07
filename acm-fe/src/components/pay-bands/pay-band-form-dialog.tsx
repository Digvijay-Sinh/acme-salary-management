"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormSelect } from "@/components/shared/form/form-select";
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
import { type JobGroup } from "@/services/job-groups.service";
import { type Location } from "@/services/locations.service";
import { type OrgLevel } from "@/services/org-levels.service";
import {
  payBandSchema,
  payBandsService,
  type PayBand,
  type PayBandFormValues,
} from "@/services/pay-bands.service";
import { PayBandScalePreview } from "./pay-band-scale-preview";

export interface PayBandFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payBand: PayBand | null;
  orgLevels: OrgLevel[];
  jobGroups: JobGroup[];
  locations: Location[];
  onSaved: () => Promise<void> | void;
}

function PayBandFormBody({
  payBand,
  orgLevels,
  jobGroups,
  locations,
  onOpenChange,
  onSaved,
}: Omit<PayBandFormDialogProps, "open">) {
  const isEditing = Boolean(payBand);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const titleId = React.useId();

  const orgLevelOptions = React.useMemo(
    () =>
      orgLevels.map((ol) => ({
        value: ol.id,
        label: `${ol.code} — ${ol.name}`,
      })),
    [orgLevels]
  );

  const jobGroupOptions = React.useMemo(
    () =>
      jobGroups.map((jg) => ({
        value: jg.id,
        label: `${jg.code} — ${jg.name}`,
      })),
    [jobGroups]
  );

  const form = useForm<PayBandFormValues>({
    resolver: zodResolver(payBandSchema),
    defaultValues: {
      orgLevelId: payBand?.orgLevelId ?? orgLevels[0]?.id ?? "",
      jobGroupId: payBand?.jobGroupId ?? jobGroups[0]?.id ?? "",
      minBasePayUsd: payBand?.minBasePayUsd ?? 0,
      midBasePayUsd: payBand?.midBasePayUsd ?? 0,
      maxBasePayUsd: payBand?.maxBasePayUsd ?? 0,
    },
  });

  const {
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = form;

  const watchedOrgLevelId = watch("orgLevelId");
  const watchedJobGroupId = watch("jobGroupId");
  const watchedMin = watch("minBasePayUsd");
  const watchedMid = watch("midBasePayUsd");
  const watchedMax = watch("maxBasePayUsd");

  const selectedOrgLevel =
    orgLevels.find((ol) => ol.id === watchedOrgLevelId) ?? payBand?.orgLevel;
  const selectedJobGroup =
    jobGroups.find((jg) => jg.id === watchedJobGroupId) ?? payBand?.jobGroup;

  const onSubmit = async (values: PayBandFormValues) => {
    setServerError(null);
    try {
      if (payBand) {
        await payBandsService.update(payBand.id, {
          minBasePayUsd: values.minBasePayUsd,
          midBasePayUsd: values.midBasePayUsd,
          maxBasePayUsd: values.maxBasePayUsd,
        });
      } else {
        await payBandsService.create(values);
      }
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      setServerError(
        getApiErrorMessage(
          error,
          "Unable to save pay scale right now. Please try again."
        )
      );
    }
  };

  return (
    <DialogContent
      aria-labelledby={titleId}
      onClose={() => onOpenChange(false)}
      className="max-w-4xl max-h-[90vh] overflow-y-auto"
    >
      <DialogHeader>
        <DialogTitle id={titleId}>
          {isEditing ? "Edit pay scale" : "Add pay scale"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Adjust USD minimum, midpoint, and maximum base pay. The org level and job group pair is locked."
            : "Define the USD base pay range for an org level and job group combination."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-unit-5 lg:grid-cols-12">
        <Form {...form}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-unit-4 lg:col-span-7"
          >
            {serverError && <InlineAlert message={serverError} />}

            <div className="grid grid-cols-1 gap-unit-4 sm:grid-cols-2">
              <FormSelect
                control={form.control}
                name="orgLevelId"
                label="Org level"
                placeholder="Select org level"
                options={orgLevelOptions}
                disabled={isEditing || isSubmitting}
                required
              />

              <FormSelect
                control={form.control}
                name="jobGroupId"
                label="Job group"
                placeholder="Select job group"
                options={jobGroupOptions}
                disabled={isEditing || isSubmitting}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-unit-4 sm:grid-cols-3">
              {(
                [
                  { name: "minBasePayUsd", label: "Minimum (USD)" },
                  { name: "midBasePayUsd", label: "Midpoint (USD)" },
                  { name: "maxBasePayUsd", label: "Maximum (USD)" },
                ] as const
              ).map(({ name, label }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          className="tabular-nums"
                          value={Number.isNaN(field.value) ? "" : field.value}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value === ""
                                ? Number.NaN
                                : Number(e.target.value)
                            )
                          }
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>

            <DialogFooter className="mt-auto pt-unit-2">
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
                  ? isEditing
                    ? "Saving..."
                    : "Creating..."
                  : isEditing
                    ? "Save changes"
                    : "Save pay scale"}
              </Button>
            </DialogFooter>
          </form>
        </Form>

        <div className="lg:col-span-5">
          <PayBandScalePreview
            orgLevelCode={selectedOrgLevel?.code ?? ""}
            jobGroupName={selectedJobGroup?.name ?? ""}
            minBasePayUsd={watchedMin}
            midBasePayUsd={watchedMid}
            maxBasePayUsd={watchedMax}
            locations={locations}
          />
        </div>
      </div>
    </DialogContent>
  );
}

export function PayBandFormDialog({
  open,
  onOpenChange,
  payBand,
  orgLevels,
  jobGroups,
  locations,
  onSaved,
}: PayBandFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <PayBandFormBody
          key={payBand?.id ?? "new"}
          payBand={payBand}
          orgLevels={orgLevels}
          jobGroups={jobGroups}
          locations={locations}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
