import { tv } from "../../utils/cn.ts";

export const root = tv({ base: "ak:flex ak:flex-col ak:gap-ui-5 ak:font-ui" });
export const group = tv({ base: "ak:flex ak:flex-col" });
export const heading = tv({
  slots: {
    root: [
      "ak:m-0 ak:mb-ui-2 ak:flex ak:items-baseline ak:gap-ui-2 ak:text-meta ak:text-ink",
      "ak:font-(weight:--ui-weight-medium)",
    ],
    detail: "ak:font-(weight:--ui-weight-body) ak:text-muted",
  },
});
export const list = tv({ base: "ak:m-0 ak:flex ak:list-none ak:flex-col ak:p-0" });

/**
 * A moment: its time in a narrow column, its mark on the rail, and what happened. The rail runs
 * from each mark to the next, so it stops at the last moment. A `raised` moment lifts what happened
 * onto a card, for one that holds more, such as a version and its changes.
 */
export const item = tv({
  slots: {
    root: [
      "ak:group/moment ak:relative ak:grid ak:grid-cols-[44px_28px_1fr] ak:gap-x-ui-2",
      "ak:max-sm:grid-cols-[38px_24px_1fr]",
    ],
    time: [
      "ak:pt-[5px] ak:text-right ak:font-code ak:text-[12px] ak:leading-none ak:text-muted",
      "ak:tabular-nums ak:[font-variant-ligatures:none]",
    ],
    track: "ak:relative ak:flex ak:justify-center",
    rail: "ak:absolute ak:top-6 ak:bottom-0 ak:w-px ak:bg-rule ak:group-last/moment:hidden",
    mark: "ak:relative ak:z-[1] ak:h-fit",
    body: "ak:flex ak:min-w-0 ak:flex-col ak:gap-[6px]",
  },
  variants: {
    dense: { true: { body: "ak:pb-ui-3" }, false: { body: "ak:pb-ui-4" } },
    raised: {
      true: {
        root: "ak:my-ui-1",
        body: "ak:mb-ui-3 ak:rounded-ui-md ak:bg-surface-2 ak:p-ui-4 ak:shadow-ui-1",
      },
    },
  },
  defaultVariants: { dense: false, raised: false },
});

/** What happened, in a sentence, with what it touched at the end of its line. */
export const text = tv({
  slots: {
    root: "ak:flex ak:min-w-0 ak:items-start ak:gap-ui-3",
    words: "ak:m-0 ak:min-w-0 ak:flex-1 ak:text-nav ak:leading-[1.45] ak:text-ink ak:text-pretty",
    aside: "ak:shrink-0 ak:text-meta ak:text-muted",
  },
});
