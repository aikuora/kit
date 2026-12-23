import { tv } from "../../utils/cn.ts";

/**
 * A funnel: a row per step, its name muted, a bar 18 px high in the first chart color as long as
 * its share of the first step, and its value in the code font at the end.
 */
export const funnelChart = tv({
  slots: {
    rows: "ak:grid ak:grid-cols-[auto_minmax(0,1fr)_auto] ak:items-center ak:gap-x-ui-2 ak:gap-y-ui-1",
    name: "ak:truncate ak:text-meta ak:text-muted",
    holder: "ak:relative ak:h-4.5 ak:w-full ak:min-w-0",
    drawing: "ak:absolute ak:inset-0 ak:block",
    bar: "ak:fill-chart-1 ak:forced-colors:fill-current",
    value: "ak:text-end ak:font-code ak:text-meta ak:text-ink ak:tabular-nums",
  },
});
