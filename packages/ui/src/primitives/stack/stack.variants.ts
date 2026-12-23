import { tv } from "../../utils/cn.ts";

export const stack = tv({
  base: "ak:flex",
  variants: {
    direction: {
      column: "ak:flex-col",
      row: "ak:flex-row ak:flex-wrap",
    },
    gap: {
      none: "",
      xs: "ak:gap-ui-1",
      sm: "ak:gap-ui-2",
      md: "ak:gap-ui-4",
      lg: "ak:gap-ui-6",
    },
    align: {
      start: "ak:items-start",
      center: "ak:items-center",
      stretch: "ak:items-stretch",
    },
  },
  defaultVariants: { direction: "column", gap: "md", align: "stretch" },
});
