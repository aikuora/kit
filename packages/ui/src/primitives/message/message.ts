import { tv } from "../../utils/cn.ts";

/**
 * A line of words under a control, about what it holds. A `hint` says what to enter or what happens
 * to it, in the muted ink. An `error` says why what was entered was refused: its words in the ink,
 * after a mark in the failure's ink as tall as their first line, so a refusal reads by a shape and
 * by words, never by color alone, as a status pill does.
 */
export const message = tv({
  slots: {
    root: "ak:m-0 ak:font-ui ak:text-meta ak:leading-[1.5]",
    mark: "ak:h-lh ak:w-4 ak:shrink-0",
  },
  variants: {
    tone: {
      hint: { root: "ak:text-muted" },
      error: {
        root: "ak:flex ak:items-start ak:gap-ui-1 ak:text-ink",
        mark: "ak:text-status-bad-ink",
      },
    },
  },
  defaultVariants: { tone: "hint" },
});
