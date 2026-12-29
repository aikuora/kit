import { statusInk } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

/** On a page's card it takes the fill the card gives it, so it stands out from it. */
export const pill = tv({
  base: [
    "ak:box-border ak:inline-flex ak:items-center ak:gap-ui-2 ak:rounded-ui-pill",
    "ak:bg-[var(--ak-pill,var(--ui-surface-2))]",
    "ak:shadow-ui-control ak:text-ink ak:font-ui ak:leading-none ak:whitespace-nowrap",
  ],
  variants: {
    size: {
      sm: "ak:px-ui-3 ak:py-ui-2 ak:text-meta",
      md: "ak:px-ui-4 ak:py-ui-2 ak:text-nav",
    },
  },
  defaultVariants: { size: "sm" },
});

/** The mark's color, one per status; its shape tells the status apart for whoever cannot see it. */
export const mark = tv({ extend: statusInk, base: "ak:size-(--ui-space-4) ak:shrink-0" });
