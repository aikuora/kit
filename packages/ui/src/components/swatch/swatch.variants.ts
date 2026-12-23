import { tv } from "../../utils/cn.ts";

/** A dot of the accent, ringed by the theme's strong rule so a pale accent still shows its edge. */
export const swatch = tv({
  base: "ak:inline-block ak:shrink-0 ak:rounded-full ak:bg-accent ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong)]",
  variants: {
    size: {
      sm: "ak:size-3",
      md: "ak:size-4",
    },
  },
  defaultVariants: { size: "sm" },
});
