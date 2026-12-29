import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/** The states `data-disabled` and `data-loading` carry, so `render` can change the element. */
export const button = tv({
  base: [
    "ak:box-border ak:inline-flex ak:items-center ak:justify-center ak:gap-ui-2",
    "ak:h-(--ui-control-md) ak:px-ui-4 ak:m-0 ak:rounded-ui-sm ak:border-0 ak:bg-transparent",
    "ak:text-ink ak:font-ui ak:text-nav ak:font-(weight:--ui-weight-medium) ak:leading-none",
    "ak:whitespace-nowrap ak:no-underline ak:cursor-pointer ak:select-none",
    "ak:transition-[background-color,box-shadow,color] ak:duration-(--ui-duration-fast) ak:ease-ui",
    "ak:motion-reduce:transition-none",
    "ak:data-disabled:cursor-not-allowed ak:data-disabled:text-disabled ak:data-disabled:shadow-none",
    "ak:data-loading:cursor-progress",
    focusRing,
  ],
  variants: {
    variant: {
      primary: [
        "ak:bg-accent ak:text-on-accent ak:shadow-ui-accent",
        "ak:not-data-disabled:hover:bg-accent-hover",
        "ak:not-data-disabled:active:bg-accent-press ak:not-data-disabled:active:shadow-ui-accent-press",
        "ak:data-disabled:bg-fill-disabled",
      ],
      /** On a surface it takes the fill the surface gives it, so it stands out from it too. */
      secondary: [
        "ak:bg-[var(--ak-secondary,var(--ui-surface-2))] ak:shadow-ui-control",
        "ak:not-data-disabled:hover:bg-[var(--ak-secondary-hover,var(--ui-surface-3))]",
        "ak:not-data-disabled:active:bg-[var(--ak-secondary-press,var(--ui-surface-press))]",
        "ak:not-data-disabled:active:shadow-ui-press",
        "ak:data-popup-open:bg-[var(--ak-secondary-press,var(--ui-surface-press))]",
        "ak:data-popup-open:shadow-ui-press",
        "ak:data-disabled:bg-fill-disabled",
      ],
      /** The one action that destroys or takes something back, in the theme's danger fill. */
      danger: [
        "ak:bg-danger ak:text-on-danger ak:shadow-ui-accent",
        "ak:not-data-disabled:hover:bg-danger-hover",
        "ak:not-data-disabled:active:bg-danger-press ak:not-data-disabled:active:shadow-ui-accent-press",
        "ak:data-disabled:bg-fill-disabled",
      ],
      ghost: [
        "ak:text-muted",
        "ak:not-data-disabled:hover:bg-hover ak:not-data-disabled:hover:text-ink",
        "ak:not-data-disabled:active:bg-press ak:not-data-disabled:active:text-ink",
        "ak:data-popup-open:bg-press ak:data-popup-open:text-ink",
        "ak:data-disabled:bg-transparent",
      ],
    },
    size: {
      sm: "ak:h-(--ui-control-sm) ak:px-ui-3 ak:gap-ui-1",
      md: "",
      lg: "ak:h-(--ui-control-lg) ak:px-ui-5 ak:text-body",
    },
    block: {
      true: "ak:w-full",
    },
    /** As wide as it is high: a button that shows a glyph alone. */
    square: {
      true: "ak:aspect-square ak:px-0",
    },
  },
  defaultVariants: { variant: "secondary", size: "md" },
});

export const icon = tv({ base: "ak:inline-flex ak:shrink-0 ak:items-center" });
