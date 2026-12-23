import { tv } from "../../utils/cn.ts";

/**
 * A heatmap: each row named at its start and each column over it, in the code font, small and
 * muted, the marked column in the ink; a cell 24 px high for each row and column, at equal widths.
 */
export const heatmapChart = tv({
  slots: {
    grid: "ak:grid ak:grid-cols-[auto_minmax(0,1fr)] ak:items-center ak:gap-ui-1",
    cells: "ak:grid ak:auto-cols-fr ak:grid-flow-col ak:gap-ui-1",
    column: "ak:truncate ak:text-center ak:font-code ak:text-meta ak:text-muted",
    row: "ak:truncate ak:pe-ui-1 ak:font-code ak:text-meta ak:text-muted",
    cell: "ak:box-border ak:block ak:h-6 ak:rounded-[5px]",
  },
  variants: {
    marked: { true: { column: "ak:text-ink" } },
  },
});
