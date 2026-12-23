import { tv } from "../../utils/cn.ts";

/** A number in a small pill: muted on a raised step, or in the accent when it asks for the person. */
export const count = tv({
  base: [
    "ak:box-border ak:inline-grid ak:h-[18px] ak:min-w-[18px] ak:place-items-center",
    "ak:rounded-ui-pill ak:px-[5px] ak:font-ui ak:text-[11px] ak:font-semibold ak:leading-none",
    "ak:tabular-nums",
  ],
  variants: {
    attention: {
      false: "ak:bg-surface-3 ak:text-muted ak:shadow-ui-control",
      true: "ak:bg-accent ak:text-on-accent",
    },
  },
  defaultVariants: { attention: false },
});
