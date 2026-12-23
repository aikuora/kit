import { tv } from "../../utils/cn.ts";

/**
 * A mini chart: a drawing small enough to sit in a row beside its figure, stretched to its box,
 * its lines keeping their width as it stretches.
 */
export const miniChart = tv({
  slots: {
    root: "ak:inline-flex ak:align-middle",
    drawing: "ak:h-6 ak:w-22 ak:overflow-visible",
    line: [
      "ak:fill-none ak:stroke-chart-1 ak:[stroke-width:1.5px] ak:[stroke-linejoin:round]",
      "ak:[vector-effect:non-scaling-stroke] ak:forced-colors:stroke-current",
    ],
    area: "ak:fill-chart-1/13 ak:forced-colors:fill-none",
  },
});
