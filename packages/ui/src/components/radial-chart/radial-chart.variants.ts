import { tv } from "../../utils/cn.ts";

/**
 * A radial chart: a ring 160 px across, sunk into the surface, the share drawn over it, and in its
 * middle the share as the figure, at a medium weight, with the value of the total under it.
 */
export const radialChart = tv({
  slots: {
    root: "ak:relative ak:m-0 ak:size-40 ak:font-ui",
    holder: "ak:size-full",
    drawing: "ak:block",
    track: "ak:fill-surface-3 ak:forced-colors:fill-none ak:forced-colors:stroke-current",
    share: "ak:fill-chart-1 ak:forced-colors:fill-current",
    caption: "ak:absolute ak:inset-0 ak:flex ak:flex-col ak:items-center ak:justify-center",
    figure: [
      "ak:text-lead ak:leading-tight ak:text-ink ak:tabular-nums",
      "ak:font-(weight:--ui-weight-medium) ak:tracking-(--ui-tracking-title)",
    ],
    detail: "ak:text-meta ak:text-muted ak:tabular-nums",
  },
});
