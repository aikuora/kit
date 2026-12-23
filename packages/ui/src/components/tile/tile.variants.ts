import { tv } from "../../utils/cn.ts";

/** Where the status mark sits: on the tile's corner, cut out of what is behind it by a ring. */
export const corner = tv({
  slots: {
    holder: "ak:absolute ak:rounded-full ak:bg-bg ak:p-[1.5px]",
    mark: "ak:bg-surface-2",
  },
  variants: {
    size: {
      xs: { holder: "ak:-right-1 ak:-bottom-1", mark: "ak:size-2.5" },
      sm: { holder: "ak:-right-[5px] ak:-bottom-[5px]", mark: "ak:size-3" },
      md: { holder: "ak:-right-1 ak:-bottom-1", mark: "ak:size-3.5" },
      lg: { holder: "ak:-right-1 ak:-bottom-1", mark: "ak:size-4" },
      xl: { holder: "ak:-right-1 ak:-bottom-1", mark: "ak:size-5" },
    },
  },
  defaultVariants: { size: "md" },
});
