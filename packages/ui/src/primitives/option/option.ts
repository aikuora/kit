import { tv } from "../../utils/cn.ts";

/**
 * A row to choose in a list that floats, a menu's item or a palette's result: the highlighted one,
 * by the keyboard or the pointer, lit by a press of the ink. A menu's rows are compact; a palette's,
 * whose results are read before they are chosen, have more room.
 */
export const optionRow = tv({
  base: [
    "ak:flex ak:cursor-pointer ak:items-center ak:rounded-ui-sm ak:px-ui-3 ak:text-nav ak:text-ink",
    "ak:outline-none ak:select-none ak:data-highlighted:bg-press",
  ],
  variants: {
    density: {
      compact: [
        "ak:min-h-8 ak:gap-ui-2 ak:py-ui-1",
        "ak:data-disabled:cursor-not-allowed ak:data-disabled:text-disabled",
      ],
      roomy: "ak:min-h-9 ak:gap-ui-3 ak:py-ui-2 ak:scroll-my-ui-2",
    },
  },
  defaultVariants: { density: "compact" },
});
