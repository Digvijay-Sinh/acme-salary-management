"use client";

import * as React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { FormFieldWrapper } from "@/components/shared/form/form-field";

export interface FormTextareaProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends React.ComponentProps<"textarea"> {
  control?: Control<TFieldValues>;
  name?: TName;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  containerClassName?: string;
}

export function FormTextarea<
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
  containerClassName,
  ...textareaProps
}: FormTextareaProps<TFieldValues, TName>) {
  const generatedId = React.useId();
  const fieldId = id ?? name ?? generatedId;

  if (control && name) {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState }) => {
          const resolvedError = fieldState.error?.message ?? error;
          const describedBy = resolvedError
            ? `${fieldId}-error`
            : hint
              ? `${fieldId}-hint`
              : undefined;

          return (
            <FormFieldWrapper
              id={fieldId}
              label={label}
              required={required}
              hint={hint}
              error={resolvedError}
              className={containerClassName}
            >
              <Textarea
                {...textareaProps}
                {...field}
                value={field.value ?? ""}
                id={fieldId}
                aria-invalid={Boolean(resolvedError) || undefined}
                aria-describedby={describedBy}
              />
            </FormFieldWrapper>
          );
        }}
      />
    );
  }

  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <FormFieldWrapper
      id={fieldId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <Textarea
        {...textareaProps}
        name={name}
        id={fieldId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
      />
    </FormFieldWrapper>
  );
}
