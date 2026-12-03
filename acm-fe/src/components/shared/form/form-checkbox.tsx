"use client";

import * as React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { AlertCircle } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "cn";

export interface FormCheckboxProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  control?: Control<TFieldValues>;
  name?: TName;
  id?: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function FormCheckbox<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  control,
  name,
  id,
  label,
  description,
  error,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  className,
}: FormCheckboxProps<TFieldValues, TName>) {
  const generatedId = React.useId();
  const fieldId = id ?? name ?? generatedId;

  function renderCheckbox(
    isChecked: boolean | undefined,
    handleChange: (nextChecked: boolean) => void,
    resolvedError?: string
  ) {
    return (
      <div className={cn("flex flex-col gap-unit-1", className)}>
        <div className="flex items-start gap-unit-2">
          <Checkbox
            id={fieldId}
            checked={isChecked}
            defaultChecked={isChecked === undefined ? defaultChecked : undefined}
            onCheckedChange={(val) => handleChange(Boolean(val))}
            disabled={disabled}
            aria-invalid={Boolean(resolvedError) || undefined}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-unit-1">
            <Label
              htmlFor={fieldId}
              className="cursor-pointer text-sm font-normal text-text"
            >
              {label}
            </Label>
            {description && (
              <p className="text-xs text-text-2">{description}</p>
            )}
          </div>
        </div>
        {resolvedError && (
          <p
            role="alert"
            className="inline-flex items-center gap-unit-1 text-xs text-orange-ink dark:text-orange-soft"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{resolvedError}</span>
          </p>
        )}
      </div>
    );
  }

  if (control && name) {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState }) =>
          renderCheckbox(
            Boolean(field.value),
            (val) => {
              field.onChange(val);
              onCheckedChange?.(val);
            },
            fieldState.error?.message ?? error
          )
        }
      />
    );
  }

  return renderCheckbox(checked, (val) => onCheckedChange?.(val), error);
}
