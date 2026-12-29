import { tv } from "../../utils/cn.ts";

/**
 * A `stack` sets each fact's label over its value, one fact under the other. A `table` sets labels
 * and values in two columns, read as rows, for many short facts such as a request's technical
 * detail; on a phone it stacks them again. Its values are a size smaller. A `row` sets each label at the start of
 * its line and the value at its end, both of one size, on a phone too: a value that does not fit
 * beside its label breaks there.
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
      row: [
        "ak:flex ak:flex-col ak:gap-ui-2 ak:leading-[1.5] ak:[&>*]:flex-row",
        "ak:[&>*]:items-baseline ak:[&>*]:justify-between ak:[&>*]:gap-ui-4 ak:[&_dt]:shrink-0 ak:[&_dt]:max-w-1/2",
        "ak:[&_dt]:text-nav ak:[&_dt]:leading-[1.5] ak:[&_dd]:min-w-0 ak:[&_dd]:text-end",
        "ak:[&_dd]:text-nav ak:[&_dd]:leading-[1.5] ak:[&_dd]:wrap-anywhere",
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
