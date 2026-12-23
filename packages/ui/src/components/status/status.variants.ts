import { statusInk, statusTint } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

/** A status as a round mark: its tint, and its shape drawn in its ink. */
export const mark = tv({
  extend: statusInk,
  base: "ak:relative ak:inline-grid ak:shrink-0 ak:place-items-center ak:rounded-full",
  variants: {
    status: {
      neutral: statusTint({ status: "neutral" }),
      success: statusTint({ status: "success" }),
      failure: statusTint({ status: "failure" }),
      waiting: statusTint({ status: "waiting" }),
    },
    size: {
      sm: "ak:size-4",
      md: "ak:size-5",
      lg: "ak:size-7",
      xl: "ak:size-14",
    },
  },
  defaultVariants: { status: "neutral", size: "md" },
});

/** A slow pulse around the mark, for something in motion now; still for whoever asks for less. */
export const pulse =
  "ak:absolute ak:inset-0 ak:rounded-full ak:shadow-[0_0_0_3px_currentColor] ak:opacity-20 ak:animate-pulse ak:motion-reduce:animate-none";

/** A status's mark and its words, in the status's ink. */
export const root = tv({
  extend: statusInk,
  base: [
    "ak:inline-flex ak:items-center ak:gap-ui-2 ak:font-ui ak:text-meta ak:leading-none",
    "ak:whitespace-nowrap",
  ],
  defaultVariants: { status: "neutral" },
});
