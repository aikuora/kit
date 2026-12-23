import { tv } from "../../utils/cn.ts";

/**
 * A pie: a circle 160 px across and its legend centered under it, the two as wide as the wider of
 * them, at the start of the line.
 */
export const pieChart = tv({
  slots: { root: "ak:w-fit ak:items-center", holder: "ak:size-40", drawing: "ak:block" },
});
