import { AlertCircle } from "lucide-react";
import { cn } from "cn";

export interface InlineAlertProps {
  message: string;
  className?: string;
}

export function InlineAlert({ message, className }: InlineAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-unit-2 rounded-inner border border-orange/30 bg-orange/14 px-unit-3 py-unit-2 text-xs text-orange-ink dark:text-orange",
        className
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
