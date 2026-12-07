"use client";

import * as React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormFieldWrapper } from "@/components/shared/form/form-field";
import { cn } from "cn";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface FormSelectProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  control?: Control<TFieldValues>;
  name?: TName;
  id?: string;
  label?: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  size?: "sm" | "default";
  className?: string;
  containerClassName?: string;
  "aria-label"?: string;
}

export function FormSelect<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  control,
  name,
  id,
  label,
  required,
  hint,
  error,
  placeholder = "Select an option",
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  size = "default",
  className,
  containerClassName,
  "aria-label": ariaLabel,
}: FormSelectProps<TFieldValues, TName>) {
  const generatedId = React.useId();
  const fieldId = id ?? name ?? generatedId;

  function renderSelect(
    currentValue: string | undefined,
    handleChange: (nextValue: string) => void,
    resolvedError?: string
  ) {
    const describedBy = resolvedError
      ? `${fieldId}-error`
      : hint
        ? `${fieldId}-hint`
        : undefined;

    return (
      <Select
        items={options}
        value={currentValue}
        defaultValue={currentValue === undefined ? defaultValue : undefined}
        onValueChange={(val) => handleChange(val ?? "")}
        disabled={disabled}
      >
        <SelectTrigger
          id={fieldId}
          size={size}
          aria-label={ariaLabel}
          aria-invalid={Boolean(resolvedError) || undefined}
          aria-describedby={describedBy}
          className={cn("w-full", className)}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
            >
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (control && name) {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState }) => {
          const resolvedError = fieldState.error?.message ?? error;
          return (
            <FormFieldWrapper
              id={fieldId}
              label={label}
              required={required}
              hint={hint}
              error={resolvedError}
              className={containerClassName}
            >
              {renderSelect(
                (field.value as string | undefined) ?? "",
                (val) => {
                  field.onChange(val);
                  onValueChange?.(val);
                },
                resolvedError
              )}
            </FormFieldWrapper>
          );
        }}
      />
    );
  }

  return (
    <FormFieldWrapper
      id={fieldId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      {renderSelect(value, (val) => onValueChange?.(val), error)}
    </FormFieldWrapper>
  );
}
