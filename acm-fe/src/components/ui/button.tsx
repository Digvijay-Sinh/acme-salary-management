import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-control border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap bento-transition outline-none select-none focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-orange [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-purple-action text-on-accent hover:bg-purple active:bg-purple-ink",
        accent:
          "bg-orange text-on-accent hover:bg-orange-soft active:bg-orange-ink",
        outline:
          "border-border-strong bg-surface-2 text-text hover:bg-surface-3 aria-expanded:bg-surface-3",
        secondary:
          "bg-surface-2 text-text hover:bg-surface-3 aria-expanded:bg-surface-3",
        ghost:
          "text-text-2 hover:bg-surface-3 hover:text-text aria-expanded:bg-surface-3",
        destructive:
          "bg-orange/14 text-orange-ink dark:text-orange border-orange/30 hover:bg-orange/20",
        link: "text-purple-ink dark:text-purple underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-unit-2 px-unit-4 has-data-[icon=inline-end]:pr-unit-3 has-data-[icon=inline-start]:pl-unit-3",
        xs: "h-7 gap-unit-1 px-unit-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-unit-2 px-unit-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-unit-2 px-unit-5 text-sm",
        icon: "size-9",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
