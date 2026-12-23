import { segment, segmentedGroup } from "../../primitives/segmented/index.ts";
import { tv } from "../../utils/cn.ts";

/** A moon and a sun in one segmented group, at the height of a small control. */
export const root = tv({ base: [...segmentedGroup, "ak:h-(--ui-control-sm)"] });
export const option = tv({
  base: [...segment, "ak:inline-flex ak:w-7 ak:items-center ak:justify-center ak:p-0"],
});
