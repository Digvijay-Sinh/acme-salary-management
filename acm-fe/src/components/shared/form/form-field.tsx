import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "cn";

export interface FormFieldWrapperProps {
  id: string;
  label?: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export function FormFieldWrapper({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: FormFieldWrapperProps) {
  return (
    <div
      data-slot="form-field"
      className={cn("flex flex-col gap-unit-2", className)}
    >
      {label && (
        <Label htmlFor={id} className="text-xs font-medium text-text">
          <span>{label}</span>
          {required && (
            <span aria-hidden="true" className="text-orange">
              *
            </span>
          )}
        </Label>
      )}
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="inline-flex items-center gap-unit-1 text-xs text-orange-ink dark:text-orange-soft"
        >
          <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-text-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
