import * as React from "react";
import { cn } from "cn";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-control border border-border-strong bg-surface-2 px-unit-3 py-unit-2 text-sm text-text bento-transition outline-none placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-orange",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
