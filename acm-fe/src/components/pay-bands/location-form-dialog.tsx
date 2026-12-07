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
import { type Currency } from "@/services/currencies.service";
import {
  locationSchema,
  locationsService,
  type Location,
  type LocationFormValues,
} from "@/services/locations.service";

export interface LocationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: Location | null;
  currencies: Currency[];
  onSaved: () => Promise<void> | void;
}

function LocationFormBody({
  location,
  currencies,
  onOpenChange,
  onSaved,
}: Omit<LocationFormDialogProps, "open">) {
  const isEditing = Boolean(location);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const titleId = React.useId();

  const currencyOptions = React.useMemo(
    () =>
      currencies.map((c) => ({
        value: c.code,
        label: `${c.code} — ${c.name} (${c.symbol})`,
      })),
    [currencies]
  );

  const form = useForm<LocationFormValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      country: location?.country ?? "",
      payMultiplier: location?.payMultiplier ?? 1,
      currencyCode: location?.currencyCode ?? currencies[0]?.code ?? "",
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = form;

  const onSubmit = async (values: LocationFormValues) => {
    setServerError(null);
    try {
      if (location) {
        await locationsService.update(location.id, values);
      } else {
        await locationsService.create(values);
      }
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      setServerError(
        getApiErrorMessage(
          error,
          "Unable to save location right now. Please try again."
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
          {isEditing ? "Edit location" : "Add location"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Update the country, pay multiplier, or local currency."
            : "Create a new location with a pay multiplier and local currency."}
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
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Country</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. India"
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
            name="payMultiplier"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs text-text">Pay multiplier</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0.0001}
                    max={99.9999}
                    step="0.0001"
                    className="tabular-nums"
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

          <FormSelect
            control={form.control}
            name="currencyCode"
            label="Currency"
            placeholder="Select currency"
            options={currencyOptions}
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
                  : "Create location"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}

export function LocationFormDialog({
  open,
  onOpenChange,
  location,
  currencies,
  onSaved,
}: LocationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <LocationFormBody
          key={location?.id ?? "new"}
          location={location}
          currencies={currencies}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
