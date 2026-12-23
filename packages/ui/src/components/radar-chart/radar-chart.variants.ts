import { tv } from "../../utils/cn.ts";

/**
 * A radar: 320 px tall across its width, or 256 px when compact, its spokes in the dim line, the
 * round values of its axis as dotted polygons, and each series a polygon in its color over a light
 * fill of it.
 */
export const radarChart = tv({
  slots: {
    holder: "ak:relative ak:w-full ak:min-w-0 ak:font-code ak:text-meta",
    drawing: "ak:absolute ak:inset-0 ak:block",
    guide: "ak:fill-none ak:stroke-rule ak:[stroke-dasharray:2px_4px]",
    spoke: "ak:stroke-line-dim",
    shape: "ak:[stroke-width:1.5px] ak:[stroke-linejoin:round]",
  },
  variants: {
    density: { comfortable: { holder: "ak:h-80" }, compact: { holder: "ak:h-64" } },
  },
});
