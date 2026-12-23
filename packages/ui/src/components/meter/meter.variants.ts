import { tv } from "../../utils/cn.ts";

/**
 * A meter: its label and, at the end of the same line, the share used, muted, in digits all as
 * wide; under them the track and its bar, as long as that share, set a little below the line.
 */
export const meter = tv({
  slots: {
    root: "ak:min-w-0 ak:font-ui",
    head: "ak:flex ak:items-baseline ak:justify-between ak:gap-ui-2 ak:text-body",
    label: "ak:min-w-0 ak:text-ink",
    share: "ak:shrink-0 ak:text-muted ak:tabular-nums",
    track: "ak:mt-ui-1",
  },
});
