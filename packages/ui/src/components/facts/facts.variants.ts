import { tv } from "../../utils/cn.ts";

/**
 * A `stack` sets each fact's label over its value, one fact under the other. A `table` sets labels
 * and values in two columns, read as rows, for many short facts such as a request's technical
 * detail; on a phone it stacks them again. Its values are a size smaller.
 */
export const root = tv({
  base: "ak:m-0 ak:font-ui",
  variants: {
    layout: {
      stack: "ak:flex ak:flex-col ak:gap-ui-4",
      table: [
        "ak:grid ak:grid-cols-1 ak:gap-y-1 ak:sm:grid-cols-[minmax(96px,auto)_1fr]",
        "ak:sm:gap-x-ui-4 ak:sm:gap-y-ui-2 ak:[&>*]:contents",
        "ak:max-sm:[&>*+*>dt]:mt-ui-2 ak:[&_dd]:text-[13px] ak:[&_dd]:leading-[1.5]",
      ],
    },
  },
  defaultVariants: { layout: "stack" },
});
export const item = tv({ base: "ak:flex ak:flex-col ak:gap-ui-1" });
export const label = tv({ base: "ak:m-0 ak:text-meta ak:text-muted" });
export const value = tv({
  base: "ak:m-0 ak:text-body ak:text-ink ak:break-words",
  variants: { mono: { true: "ak:font-code" } },
});
