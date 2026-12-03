"use client";

import * as React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Eye, EyeOff, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormFieldWrapper } from "@/components/shared/form/form-field";
import { cn } from "cn";

export interface BaseFormInputProps
  extends Omit<React.ComponentProps<"input">, "prefix"> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  leadingIcon?: React.ReactNode;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  containerClassName?: string;
}

export interface ControlledFormInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends BaseFormInputProps {
  control?: Control<TFieldValues>;
  name?: TName;
}

function InputWithAdornments({
  id,
  type = "text",
  error,
  hint,
  leadingIcon,
  prefix,
  suffix,
  className,
  ...props
}: BaseFormInputProps & { id: string }) {
  const [showPassword, setShowPassword] = React.useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className="relative flex items-center">
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3 flex items-center text-text-3 [&_svg]:size-4">
          {leadingIcon}
        </span>
      )}
      {prefix && !leadingIcon && (
        <span className="pointer-events-none absolute left-3 text-xs font-medium text-text-2 tabular-nums">
          {prefix}
        </span>
      )}
      <Input
        id={id}
        type={resolvedType}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          (leadingIcon || prefix) && "pl-unit-8",
          (suffix || isPassword) && "pr-unit-8",
          type === "number" && "tabular-nums",
          className
        )}
        {...props}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          className="absolute right-2.5 flex size-6 items-center justify-center rounded-sm text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-purple"
        >
          {showPassword ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      )}
      {suffix && !isPassword && (
        <span className="pointer-events-none absolute right-3 text-xs text-text-2 tabular-nums">
          {suffix}
        </span>
      )}
    </div>
  );
}

export function FormInput<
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
  ...inputProps
}: ControlledFormInputProps<TFieldValues, TName>) {
  const generatedId = React.useId();
  const fieldId = id ?? name ?? generatedId;

  if (control && name) {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState }) => (
          <FormFieldWrapper
            id={fieldId}
            label={label}
            required={required}
            hint={hint}
            error={fieldState.error?.message ?? error}
            className={containerClassName}
          >
            <InputWithAdornments
              {...inputProps}
              {...field}
              value={field.value ?? ""}
              id={fieldId}
              hint={hint}
              error={fieldState.error?.message ?? error}
            />
          </FormFieldWrapper>
        )}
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
      <InputWithAdornments
        {...inputProps}
        name={name}
        id={fieldId}
        hint={hint}
        error={error}
      />
    </FormFieldWrapper>
  );
}

export function SearchInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControlledFormInputProps<TFieldValues, TName>) {
  return (
    <FormInput
      type="search"
      leadingIcon={<Search />}
      placeholder="Search..."
      {...props}
    />
  );
}

export function PasswordInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControlledFormInputProps<TFieldValues, TName>) {
  return <FormInput type="password" {...props} />;
}

export function NumberInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControlledFormInputProps<TFieldValues, TName>) {
  return <FormInput type="number" {...props} />;
}
