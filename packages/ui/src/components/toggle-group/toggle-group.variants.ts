import { segment, segmentedGroup } from "../../primitives/segmented/index.ts";
import { tv } from "../../utils/cn.ts";

/** The options sit in one segmented group, as a page's tabs do, since both choose one of a few. */
export const root = tv({ base: [...segmentedGroup, "ak:w-fit"] });

/** An option: a segment, muted until it is the one chosen, which Base UI marks pressed. */
export const option = tv({
  base: [
    ...segment,
    "ak:box-border ak:inline-flex ak:h-7 ak:items-center ak:justify-center ak:gap-ui-1 ak:px-ui-3",
    "ak:m-0 ak:font-ui ak:text-nav ak:font-(weight:--ui-weight-medium) ak:leading-none",
    "ak:whitespace-nowrap ak:select-none",
    "ak:data-pressed:bg-press ak:data-pressed:text-ink",
  ],
});
