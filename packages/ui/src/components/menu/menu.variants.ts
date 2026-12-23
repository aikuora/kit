import { groupLabel as groupLabelLook } from "../../primitives/label/index.ts";
import { optionRow } from "../../primitives/option/index.ts";
import { overlaySurface } from "../../primitives/overlay/index.ts";
import { separator as separatorLook } from "../../primitives/separator/index.ts";
import { tv } from "../../utils/cn.ts";

/** The menu's box: the overlay surface, growing from its button, never taller than the screen. */
export const popup = tv({
  base: [
    ...overlaySurface,
    "ak:box-border ak:min-w-48 ak:max-h-(--available-height) ak:overflow-y-auto ak:overscroll-contain",
    "ak:rounded-ui-lg ak:p-ui-1 ak:origin-(--transform-origin) ak:duration-(--ui-duration-fast)",
  ],
});

/** An item: a compact option row. */
export const item = tv({ extend: optionRow, defaultVariants: { density: "compact" } });

/** The mark of the chosen item, at the end of its row. */
export const check = tv({ base: "ak:ml-auto ak:inline-flex ak:shrink-0 ak:pl-ui-3 ak:text-ink" });

export const groupLabel = tv({ base: groupLabelLook });
export const separator = tv({ base: separatorLook });

/** The chevron a trigger shows to say it opens a menu, pushed to the trigger's end. */
export const triggerIcon = tv({ base: "ak:ml-auto ak:size-3.5 ak:shrink-0 ak:text-muted" });
