import { statusInk } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A line of words on a faint tint of a status. The words are in the ink, which reads on every tint;
 * the glyph before them carries the status's own ink, as an error under a field does.
 */
export const notice = tv({
  slots: {
    root: [
      "ak:box-border ak:flex ak:items-start ak:gap-ui-2 ak:rounded-ui-sm ak:px-ui-3 ak:py-ui-2",
      "ak:font-ui ak:text-meta ak:leading-[1.5] ak:text-ink",
    ],
    icon: "ak:inline-flex ak:h-lh ak:shrink-0 ak:items-center ak:[&>svg]:size-3.5",
  },
  variants: {
    status: {
      neutral: { root: "ak:bg-press", icon: statusInk({ status: "neutral" }) },
      success: { root: "ak:bg-status-ok/12", icon: statusInk({ status: "success" }) },
      failure: { root: "ak:bg-status-bad/12", icon: statusInk({ status: "failure" }) },
      waiting: { root: "ak:bg-status-wait/12", icon: statusInk({ status: "waiting" }) },
    },
  },
  defaultVariants: { status: "neutral" },
});
