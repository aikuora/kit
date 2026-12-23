import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/** A person's initials on a round raised tile, a size each for a line of text, a row and a card. */
export const avatar = tv({
  base: tile({ shape: "round", look: "raised" }),
  variants: {
    size: {
      xs: "ak:size-5 ak:text-[9px]",
      sm: "ak:size-6 ak:text-[10px]",
      md: "ak:size-8 ak:text-[12px]",
      lg: "ak:size-11 ak:text-[15px]",
    },
  },
  defaultVariants: { size: "md" },
});
