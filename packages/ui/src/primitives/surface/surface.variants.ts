import { tv } from "../../utils/cn.ts";
import { grounded, lifted } from "../lift/index.ts";

/** A surface is a fill step lit from above, never an outline. */
export const surface = tv({
  base: "ak:relative ak:box-border ak:rounded-ui-lg ak:text-muted ak:font-ui",
  variants: {
    tone: {
      base: ["ak:bg-surface-1 ak:shadow-ui-1", lifted],
      raised: ["ak:bg-surface-raised ak:bg-(image:--ui-light) ak:shadow-ui-2", lifted],
      overlay: [
        "ak:bg-surface-overlay ak:shadow-ui-3 ak:backdrop-blur-(--ui-blur-overlay)",
        lifted,
      ],
      sunk: ["ak:bg-surface-sunk ak:shadow-ui-well", grounded],
    },
    padding: {
      none: "",
      md: "ak:p-ui-5",
    },
  },
  defaultVariants: { tone: "base", padding: "md" },
});
