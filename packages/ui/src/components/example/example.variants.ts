import { surface } from "../../primitives/surface/index.ts";
import { tv } from "../../utils/cn.ts";

export const example = tv({
  slots: {
    /** The frame: a surface one step up, around the bar and the panel shown. */
    root: [surface({ padding: "none" }), "ak:m-0 ak:block ak:p-1.5"],
    tabs: "ak:gap-1.5",
    /** The bar above the panel: the title at its start, the tabs and the copy button at its end. */
    bar: [
      "ak:relative ak:flex ak:flex-wrap ak:items-center ak:justify-between ak:gap-x-ui-5",
      "ak:gap-y-ui-2 ak:pt-ui-1 ak:pr-ui-1 ak:pb-0.5 ak:pl-ui-3",
    ],
    title: "ak:m-0 ak:text-nav ak:font-medium ak:text-ink",
    controls: "ak:ml-auto ak:flex ak:items-center ak:gap-ui-2",
    /** The stage a live example draws on: its theme's own ground, a well below the frame. */
    preview: [
      "ak:flex ak:min-h-36 ak:flex-wrap ak:items-center ak:justify-center ak:rounded-ui-md",
      "ak:p-ui-6 ak:shadow-ui-well ak:sm:p-ui-7",
    ],
    code: "ak:min-w-0",
  },
});
