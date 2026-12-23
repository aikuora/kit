import { tv } from "../../utils/cn.ts";

/** A surface is a fill step lit from above, never an outline. */
export const surface = tv({
  base: "ak:relative ak:box-border ak:rounded-ui-lg ak:text-muted ak:font-ui",
  variants: {
    tone: {
      base: "ak:bg-surface-1 ak:shadow-ui-1",
      raised: "ak:bg-surface-raised ak:bg-(image:--ui-light) ak:shadow-ui-2",
      overlay: "ak:bg-surface-overlay ak:shadow-ui-3 ak:backdrop-blur-(--ui-blur-overlay)",
      sunk: "ak:bg-surface-sunk ak:shadow-ui-well",
    },
    padding: {
      none: "",
      md: "ak:p-ui-5",
    },
  },
  defaultVariants: { tone: "base", padding: "md" },
});
