import { tv } from "../../utils/cn.ts";

/** A segmented bar: one bar as tall as a thin control's text, across its width, its legend under it. */
export const segmentedBar = tv({
  slots: {
    holder: "ak:relative ak:h-2.5 ak:w-full ak:min-w-0",
    drawing: "ak:absolute ak:inset-0 ak:block",
  },
});
