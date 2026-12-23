import { tv } from "../../utils/cn.ts";

/**
 * A bar, or a part of a stacked one: its series' color, its corners rounded a touch. With one
 * series and a marked category, the marked bar is the first color and the others the second, as
 * today stands out among the days.
 */
export const bar = tv({
  base: "",
  variants: {
    place: {
      0: "ak:fill-chart-1 ak:forced-colors:fill-current",
      1: "ak:fill-chart-2 ak:forced-colors:fill-current",
      2: "ak:fill-chart-3 ak:forced-colors:fill-current",
      3: "ak:fill-chart-4 ak:forced-colors:fill-current",
      rest: "ak:fill-line-dim ak:forced-colors:fill-current",
    },
  },
  defaultVariants: { place: 0 },
});
