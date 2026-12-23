import { tv } from "../../utils/cn.ts";

/**
 * The way something travels, stop after stop. Down, while its room is narrow: each stop a row, its
 * glyph beside its name, and what crosses to it on a line from the stop before. Across, from 520
 * pixels of its own width: the stops side by side at equal widths, each crossing between two of
 * them under an arrow. The columns are the stops' and the crossings', which every stop after the
 * first takes two of, so the stops line up whatever their words.
 */
export const flow = tv({
  slots: {
    root: "ak:@container ak:font-ui",
    list: [
      "ak:m-0 ak:grid ak:list-none ak:grid-cols-1 ak:p-0",
      "ak:@[520px]:grid-cols-(--flow-columns) ak:@[520px]:items-start",
    ],
    stop: [
      "ak:flex ak:min-w-0 ak:flex-col",
      "ak:@[520px]:not-first:col-span-2 ak:@[520px]:grid ak:@[520px]:grid-cols-subgrid",
      "ak:@[520px]:items-start",
    ],
    point: [
      "ak:grid ak:min-w-0 ak:grid-cols-[auto_minmax(0,1fr)] ak:items-center ak:gap-x-ui-3",
      "ak:gap-y-[2px] ak:[&>:first-child]:row-span-2",
      "ak:@[520px]:flex ak:@[520px]:flex-col ak:@[520px]:items-center ak:@[520px]:text-center",
    ],
    crossing: [
      "ak:flex ak:items-center ak:gap-ui-2 ak:py-ui-2 ak:pl-[17px] ak:text-[12px]",
      "ak:leading-tight ak:text-muted",
      "ak:@[520px]:flex-col ak:@[520px]:gap-1 ak:@[520px]:px-ui-2 ak:@[520px]:pt-[14px]",
      "ak:@[520px]:pb-0",
    ],
    line: "ak:block ak:h-5 ak:w-px ak:shrink-0 ak:bg-flow ak:@[520px]:hidden",
    arrow: "ak:hidden ak:size-3.5 ak:text-line-dim ak:@[520px]:block",
    words: "ak:max-w-[120px] ak:@[520px]:text-center",
    name: "ak:text-nav ak:font-(weight:--ui-weight-medium) ak:text-ink ak:@[520px]:mt-ui-3",
    caption: "ak:text-meta ak:leading-snug ak:text-muted",
  },
});
