import { tv } from "../../utils/cn.ts";

/** What something reports: nothing yet, that it went well, that it failed, or that it waits. */
export type Status = "neutral" | "success" | "failure" | "waiting";

/** What assistive technology reads for each status, unless the builder words it. */
export const STATUS_LABELS: Record<Status, string> = {
  neutral: "No status",
  success: "Succeeded",
  failure: "Failed",
  waiting: "Waiting",
};

/**
 * The ink of each status, for a mark or for words: the theme's status inks, which reach AA as text
 * on its grounds and surfaces; a neutral status in the muted ink.
 */
export const statusInk = tv({
  variants: {
    status: {
      neutral: "ak:text-muted",
      success: "ak:text-status-ok-ink",
      failure: "ak:text-status-bad-ink",
      waiting: "ak:text-status-wait-ink",
    },
  },
  defaultVariants: { status: "neutral" },
});

/**
 * The ground of each status under a mark or a line of words: a faint tint of the status's color,
 * so its ink still reads on it; a neutral status has no ground, only a ring of the strong rule.
 */
export const statusTint = tv({
  variants: {
    status: {
      neutral: "ak:shadow-[inset_0_0_0_1.5px_var(--ui-rule-strong)]",
      success: "ak:bg-status-ok/20",
      failure: "ak:bg-status-bad/20",
      waiting: "ak:bg-status-wait/20",
    },
  },
  defaultVariants: { status: "neutral" },
});
