import { tv } from "../../utils/cn.ts";

/**
 * A page's head: its words in one column, and its actions beside them on a wide screen, at their
 * foot, or under them on a narrow one. The words are spaced by their own margins, not the grid's
 * gap, so the rows the actions span and the words leave empty take no room.
 */
export const root = tv({
  base: "ak:grid ak:grid-cols-1 ak:font-ui ak:md:grid-cols-[minmax(0,1fr)_auto] ak:md:gap-x-ui-4",
});

export const eyebrow = tv({
  base: "ak:flex ak:items-center ak:gap-ui-2 ak:text-meta ak:text-muted ak:md:col-start-1",
});

/** The page's state as a plain sentence, in the display weight. */
export const title = tv({
  base: [
    "ak:m-0 ak:max-w-[900px] ak:text-[26px] ak:leading-[1.12] ak:font-(weight:--ui-weight-display)",
    "ak:tracking-(--ui-tracking-heading) ak:text-ink ak:text-balance ak:md:col-start-1 ak:md:text-[34px]",
    "ak:not-first:mt-ui-2",
  ],
});

export const lead = tv({
  base: [
    "ak:m-0 ak:max-w-[640px] ak:text-body ak:leading-[1.55] ak:text-muted ak:text-pretty",
    "ak:not-first:mt-ui-2 ak:md:col-start-1",
  ],
});

export const actions = tv({
  base: [
    "ak:mt-ui-4 ak:flex ak:shrink-0 ak:flex-wrap ak:items-center ak:gap-ui-2",
    "ak:md:col-start-2 ak:md:row-span-3 ak:md:row-start-1 ak:md:mt-0 ak:md:self-end",
  ],
});
