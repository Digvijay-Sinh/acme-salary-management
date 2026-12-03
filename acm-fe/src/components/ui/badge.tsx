import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-unit-1 overflow-hidden rounded-pill border px-unit-3 py-unit-1 text-xs font-medium whitespace-nowrap bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 has-data-[icon=inline-end]:pr-unit-2 has-data-[icon=inline-start]:pl-unit-2 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "border-purple/30 bg-purple/14 text-purple-ink dark:text-purple-soft",
        success:
          "border-green/30 bg-green/14 text-green-ink dark:text-green",
        warning:
          "border-orange/30 bg-orange/14 text-orange-ink dark:text-orange-soft",
        highlight:
          "border-transparent bg-yellow text-on-yellow",
        neutral:
          "border-border-strong bg-surface-2 text-text-2",
        outline:
          "border-border-strong bg-transparent text-text",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

function Badge({
  className,
  variant = "neutral",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants };
