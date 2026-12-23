import { surface } from "../../primitives/surface/index.ts";
import { tv } from "../../utils/cn.ts";

/** The code face every entry's name, type and value are set in. */
const CODE = "ak:font-code ak:text-meta ak:[font-variant-ligatures:none]";

/**
 * A row spans the table and lays its cells on the table's own columns, so every row's cells line up
 * whatever each holds; its detail sits under them, the row's width. On a phone the row stacks.
 */
const ROW = [
  "ak:col-span-full ak:grid ak:grid-cols-subgrid ak:border-0 ak:border-b ak:border-solid",
  "ak:border-rule ak:px-ui-4 ak:max-sm:px-ui-3",
];

export const referenceTable = tv({
  slots: {
    root: [surface({ padding: "none" }), "ak:overflow-hidden"],
    /**
     * The name's column, 12.5rem inside the row's padding, the value's, and the third's, as wide as
     * its widest entry up to 16rem, so a short value such as `'On this page'` never wraps.
     */
    table: [
      "ak:grid ak:w-full ak:gap-x-ui-4 ak:border-collapse ak:text-nav ak:max-sm:grid-cols-1",
      "ak:[&>tbody:last-child>tr:last-child]:border-b-0",
    ],
    caption: "ak:sr-only",
    head: "ak:col-span-full ak:grid ak:grid-cols-subgrid ak:max-sm:hidden",
    headRow: [...ROW, "ak:pt-ui-3 ak:pb-ui-2"],
    column: "ak:p-0 ak:text-left ak:text-meta ak:font-normal ak:text-muted",
    group: "ak:col-span-full ak:grid ak:grid-cols-subgrid",
    groupRow: [...ROW, "ak:pt-ui-5 ak:pb-ui-2"],
    groupTitle: "ak:col-span-full ak:p-0 ak:text-left ak:font-normal ak:text-ink",
    row: [...ROW, "ak:gap-y-ui-2 ak:py-ui-3 ak:max-sm:py-ui-4"],
    name: [
      CODE,
      "ak:min-w-0 ak:p-0 ak:text-left ak:align-top ak:font-normal ak:text-ink",
      "ak:[overflow-wrap:anywhere]",
    ],
    note: "ak:mt-ui-1 ak:block ak:font-ui ak:text-meta ak:text-muted",
    cell: [
      "ak:min-w-0 ak:p-0 ak:text-left ak:align-top",
      "ak:max-sm:flex ak:max-sm:items-baseline ak:max-sm:gap-ui-3",
      "ak:max-sm:before:w-14 ak:max-sm:before:shrink-0 ak:max-sm:before:font-ui",
      "ak:max-sm:before:text-meta ak:max-sm:before:text-muted",
      "ak:max-sm:before:content-[attr(data-label)]",
    ],
    detail: [
      "ak:col-span-full ak:p-0 ak:text-left ak:text-nav ak:leading-[1.6] ak:text-muted",
      "ak:[&_ul]:m-0 ak:[&_ul]:mt-ui-1 ak:[&_ul]:grid ak:[&_ul]:list-disc ak:[&_ul]:gap-ui-1",
      "ak:[&_ul]:pl-ui-4 ak:[&_li]:marker:text-subtle",
    ],
    code: [CODE, "ak:text-ink ak:[overflow-wrap:anywhere]"],
    type: [CODE, "ak:block ak:min-w-0 ak:text-ink ak:[overflow-wrap:anywhere]"],
    member: "ak:block",
    bar: "ak:text-muted",
    none: "ak:text-muted",
  },
  variants: {
    /** Two columns, a name and a value, or three, a name, a value and a short one, such as a default. */
    columns: {
      2: { table: "ak:grid-cols-[calc(12.5rem+var(--ui-space-4))_minmax(0,1fr)]" },
      3: {
        table: "ak:grid-cols-[calc(12.5rem+var(--ui-space-4))_minmax(0,1fr)_fit-content(16rem)]",
      },
    },
  },
  defaultVariants: { columns: 2 },
});
