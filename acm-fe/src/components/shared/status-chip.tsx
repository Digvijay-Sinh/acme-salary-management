import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Minus,
} from "lucide-react";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { cn } from "cn";
import type { VariantProps } from "class-variance-authority";

export type CompensationBandStatus =
  | "within-band"
  | "below-band"
  | "above-band"
  | "active"
  | "selected"
  | "neutral";

const STATUS_CONFIG: Record<
  CompensationBandStatus,
  {
    badgeVariant: VariantProps<typeof badgeVariants>["variant"];
    defaultLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  "within-band": {
    badgeVariant: "success",
    defaultLabel: "Within band",
    Icon: CheckCircle2,
  },
  "below-band": {
    badgeVariant: "warning",
    defaultLabel: "Below band",
    Icon: ArrowDownRight,
  },
  "above-band": {
    badgeVariant: "warning",
    defaultLabel: "Above band",
    Icon: ArrowUpRight,
  },
  active: {
    badgeVariant: "success",
    defaultLabel: "Active",
    Icon: CircleDot,
  },
  selected: {
    badgeVariant: "highlight",
    defaultLabel: "Selected",
    Icon: CheckCircle2,
  },
  neutral: {
    badgeVariant: "neutral",
    defaultLabel: "Unassigned",
    Icon: Minus,
  },
};

export interface StatusChipProps {
  status: CompensationBandStatus;
  label?: string;
  showIcon?: boolean;
  className?: string;
}

export function StatusChip({
  status,
  label,
  showIcon = true,
  className,
}: StatusChipProps) {
  const { badgeVariant, defaultLabel, Icon } = STATUS_CONFIG[status];

  return (
    <Badge variant={badgeVariant} className={className}>
      {showIcon && <Icon aria-hidden="true" />}
      <span>{label ?? defaultLabel}</span>
    </Badge>
  );
}

export interface ActionChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: React.ReactNode;
}

export function ActionChip({
  selected = false,
  icon,
  children,
  className,
  type = "button",
  ...props
}: ActionChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-7 items-center gap-unit-2 rounded-pill border px-unit-3 text-xs font-medium bento-transition outline-none focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
        selected
          ? "border-transparent bg-yellow text-on-yellow"
          : "border-border-strong bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text",
        className
      )}
      {...props}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}
