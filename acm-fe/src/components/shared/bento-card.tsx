import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "cn";

export interface BentoCardProps
  extends Omit<React.ComponentProps<typeof Card>, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}

export function BentoCard({
  title,
  description,
  action,
  footer,
  contentClassName,
  children,
  className,
  ...props
}: BentoCardProps) {
  const hasHeader = Boolean(title || description || action);

  return (
    <Card className={className} {...props}>
      {hasHeader && (
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
          {action && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      <CardContent className={contentClassName}>{children}</CardContent>
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  );
}

export function InnerPanel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="inner-panel"
      className={cn(
        "rounded-inner border border-border-subtle bg-surface-2 p-unit-4",
        className
      )}
      {...props}
    />
  );
}

const accentTileVariants = cva(
  "inline-flex size-9 shrink-0 items-center justify-center rounded-control text-on-accent [&_svg]:size-4",
  {
    variants: {
      tone: {
        purple: "bg-purple-action",
        orange: "bg-orange",
        green: "bg-green",
        yellow: "bg-yellow text-on-yellow",
        neutral: "bg-surface-2 text-text border border-border-strong",
      },
    },
    defaultVariants: {
      tone: "purple",
    },
  }
);

export interface AccentTileProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof accentTileVariants> {}

export function AccentTile({ tone, className, ...props }: AccentTileProps) {
  return (
    <div
      data-slot="accent-tile"
      className={cn(accentTileVariants({ tone }), className)}
      {...props}
    />
  );
}
