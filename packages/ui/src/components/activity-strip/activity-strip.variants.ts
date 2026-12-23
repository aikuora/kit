import { tv } from "../../utils/cn.ts";

/**
 * An activity strip: a cell 20 px high per day, side by side at equal widths, and under the marked
 * day the marker's dot in the first chart color.
 */
export const activityStrip = tv({
  slots: {
    root: "ak:m-0 ak:grid ak:min-w-0 ak:list-none ak:auto-cols-fr ak:grid-flow-col ak:gap-ui-1 ak:p-0",
    day: "ak:flex ak:min-w-0 ak:flex-col ak:items-center ak:gap-ui-1",
    cell: "ak:box-border ak:block ak:h-5 ak:w-full ak:rounded-[5px]",
    dot: "ak:block ak:size-1 ak:rounded-full",
  },
  variants: {
    marked: {
      true: { dot: "ak:bg-chart-1 ak:forced-colors:border ak:forced-colors:border-solid" },
    },
  },
});
