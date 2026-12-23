import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A list of things, one to a row, rows parted by the rule: each a mark, its name and a detail line
 * under it, and an action at the row's end. A name that is an identifier is set in the code font
 * and breaks anywhere, so a long one stays whole on a phone. With no item, an edge of the rule
 * around a line that says why.
 */
export const itemList = tv({
  slots: {
    root: "ak:m-0 ak:flex ak:list-none ak:flex-col ak:divide-y ak:divide-rule ak:p-0 ak:font-ui",
    item: "ak:flex ak:items-center ak:gap-ui-3 ak:py-ui-3",
    content: "ak:flex ak:min-w-0 ak:flex-1 ak:flex-col ak:gap-ui-1",
    name: "ak:text-nav ak:wrap-anywhere ak:text-ink",
    detail: "ak:text-meta ak:text-muted",
    action: "ak:flex ak:shrink-0 ak:items-center ak:gap-ui-2",
    empty: [
      "ak:box-border ak:flex ak:items-start ak:gap-ui-3 ak:rounded-ui-md ak:px-ui-4 ak:py-ui-3",
      "ak:font-ui ak:inset-ring ak:inset-ring-rule",
    ],
    emptyIcon: "ak:mt-ui-1 ak:inline-flex ak:shrink-0 ak:text-subtle",
    emptyText: "ak:m-0 ak:text-nav ak:leading-normal ak:text-muted",
  },
  variants: {
    mono: {
      true: { name: "ak:font-code" },
      false: { name: "ak:font-(weight:--ui-weight-medium)" },
    },
  },
  defaultVariants: { mono: false },
});

/** The mark at a row's start: a small tile, an edge alone unless told otherwise. */
export const mark = tv({ extend: tile, defaultVariants: { size: "sm", look: "outline" } });
