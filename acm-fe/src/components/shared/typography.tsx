import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const typographyVariants = cva("text-text", {
  variants: {
    variant: {
      stat: "text-2xl sm:text-3xl font-medium tabular-nums",
      lg: "text-lg font-medium",
      md: "text-base font-medium",
      sm: "text-sm font-medium",
      xs: "text-xs font-normal text-text-2",
      "2xs": "fs-2xs font-normal text-text-3",
    },
    tone: {
      default: "text-text",
      secondary: "text-text-2",
      muted: "text-text-3",
      accent: "text-on-accent",
      purple: "text-purple-ink dark:text-purple-soft",
      green: "text-green-ink dark:text-green",
      orange: "text-orange-ink dark:text-orange-soft",
    },
    tabular: {
      true: "tabular-nums",
      false: "",
    },
  },
  defaultVariants: {
    variant: "sm",
    tabular: false,
  },
});

type TypographyElement = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";

export interface TypographyProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof typographyVariants> {
  as?: TypographyElement;
}

export function Typography({
  as: Component = "p",
  variant = "sm",
  tone,
  tabular,
  className,
  ...props
}: TypographyProps) {
  return (
    <Component
      data-slot="typography"
      className={cn(typographyVariants({ variant, tone, tabular }), className)}
      {...props}
    />
  );
}
