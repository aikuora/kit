import { focusRing } from "../../primitives/focus/index.ts";
import { segment, segmentedGroup } from "../../primitives/segmented/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({ base: "ak:flex ak:flex-col ak:gap-ui-3 ak:font-ui" });

/** The tabs sit in one segmented group, as a site's mode switch does. */
export const list = tv({ base: [...segmentedGroup, "ak:self-start"] });

/** A tab: a segment, muted until it is the one shown. */
export const tab = tv({
  base: [
    ...segment,
    "ak:box-border ak:inline-flex ak:h-7 ak:items-center ak:justify-center ak:gap-ui-1 ak:px-ui-3",
    "ak:m-0 ak:font-ui ak:text-nav ak:font-(weight:--ui-weight-medium) ak:leading-none",
    "ak:whitespace-nowrap ak:select-none",
    "ak:data-disabled:cursor-not-allowed ak:data-disabled:text-disabled",
  ],
});

export const panel = tv({ base: ["ak:min-w-0 ak:rounded-ui-md", focusRing] });
