import { statusInk } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({
  base: [
    "ak:flex ak:flex-wrap ak:items-center ak:gap-x-ui-1 ak:gap-y-1 ak:font-ui ak:text-meta",
    "ak:leading-snug",
  ],
});

/**
 * A step of the trail: a chevron from the one before, its quiet label, then what it was. The words
 * of a step with no status are in the ink; a status says how it ended in that status's ink.
 */
export const step = tv({
  slots: {
    root: "ak:group/trail ak:inline-flex ak:items-center ak:gap-x-ui-1",
    chevron: "ak:size-3 ak:text-muted ak:group-first/trail:hidden",
    label: "ak:text-muted",
  },
});

export const value = tv({
  extend: statusInk,
  variants: { status: { plain: "ak:text-ink" } },
  defaultVariants: { status: "plain" },
});
