import { tv } from "../../utils/cn.ts";

/** A scatter: as tall as its density across its width, its points dots of the dim line. */
export const scatterChart = tv({
  slots: {
    holder: "ak:relative ak:w-full ak:min-w-0 ak:font-code ak:text-meta",
    drawing: "ak:absolute ak:inset-0 ak:block ak:overflow-visible",
    point: "ak:fill-line-dim ak:forced-colors:fill-current",
  },
});
