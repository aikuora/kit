import { tv } from "../../utils/cn.ts";

/**
 * A calendar heatmap: a square 12 px across per day, a column per week and a row per weekday, the
 * name of each month over the week it starts in, in the code font, small and muted; today outlined
 * in the ink, as wide as the focus ring.
 */
export const calendarHeatmap = tv({
  slots: {
    root: "ak:flex ak:w-fit ak:flex-col ak:gap-ui-1",
    months: "ak:grid ak:auto-cols-[12px] ak:grid-flow-col ak:gap-ui-1",
    month: "ak:overflow-visible ak:font-code ak:text-meta ak:whitespace-nowrap ak:text-muted",
    days: "ak:grid ak:auto-cols-[12px] ak:grid-flow-col ak:grid-rows-7 ak:gap-ui-1",
    day: "ak:box-border ak:block ak:size-3 ak:rounded-[2px]",
  },
  variants: {
    outside: { true: { day: "ak:invisible" } },
    today: {
      true: {
        day: [
          "ak:outline-solid ak:outline-(length:--ui-focus-width) ak:outline-ink",
          "ak:-outline-offset-(length:--ui-focus-width)",
        ],
      },
    },
  },
});
