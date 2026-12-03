import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-control border border-border-strong bg-surface-2 px-unit-3 py-unit-2 text-sm text-text bento-transition outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-orange",
        className
      )}
      {...props}
    />
  );
}

export { Input };
