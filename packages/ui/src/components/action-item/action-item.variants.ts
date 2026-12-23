import { tv } from "../../utils/cn.ts";

/**
 * One thing that needs the person: what it is about (`Media`), its words in a column, and its one
 * action, beside the words on a wide screen and under them on a phone, or always under them when
 * stacked, for a narrow place. A done item is quieter.
 */
export const root = tv({
  base: [
    "ak:group/action ak:grid ak:grid-cols-[auto_minmax(0,1fr)] ak:items-start ak:gap-x-ui-4",
    "ak:font-ui ak:sm:grid-cols-[auto_minmax(0,1fr)_auto]",
    "ak:sm:data-stacked:grid-cols-[auto_minmax(0,1fr)]",
  ],
});

export const media = tv({
  base: "ak:col-start-1 ak:row-start-1 ak:pt-[2px] ak:group-data-done/action:opacity-70",
});

export const content = tv({
  base: "ak:col-start-2 ak:row-start-1 ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-1",
});

export const title = tv({
  base: [
    "ak:m-0 ak:text-body ak:leading-[1.35] ak:font-(weight:--ui-weight-medium) ak:text-ink",
    "ak:group-data-done/action:text-muted",
  ],
});

export const description = tv({
  base: "ak:m-0 ak:text-nav ak:leading-[1.5] ak:text-muted ak:text-pretty",
});

/** Where the item lives: its places, a chevron between each two. */
export const context = tv({
  slots: {
    root: [
      "ak:mt-[2px] ak:flex ak:flex-wrap ak:items-center ak:gap-x-ui-1 ak:gap-y-1 ak:text-[12px]",
      "ak:text-muted",
    ],
    place: "ak:inline-flex ak:items-center ak:gap-ui-1 ak:whitespace-nowrap",
    chevron: "ak:size-2.5",
  },
});

export const actions = tv({
  base: [
    "ak:col-start-2 ak:row-start-2 ak:mt-ui-3 ak:flex ak:flex-wrap ak:gap-ui-2",
    "ak:sm:col-start-3 ak:sm:row-start-1 ak:sm:mt-0 ak:sm:self-center",
    "ak:sm:group-data-stacked/action:col-start-2 ak:sm:group-data-stacked/action:row-start-2",
    "ak:sm:group-data-stacked/action:mt-ui-3 ak:sm:group-data-stacked/action:self-start",
  ],
});
