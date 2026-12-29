import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { item, label, root, value } from "./facts.variants.ts";

export type RootProps = PartProps<"dl"> &
  VariantProps<typeof root> & {
    /**
     * `stack` sets each label over its value; `table` sets labels and values in two columns, for
     * many short facts, and stacks them again on a phone; `row` sets each label at the start of a
     * line and its value at the end, on a phone too, for a few facts in a narrow column.
     * @default 'stack'
     */
    layout?: "stack" | "table" | "row";
  };

/** The facts of a thing, as a description list: each one a label and its value. */
export function Root({ layout, ...rest }: RootProps): ReactElement {
  return usePart("dl", root({ layout }), rest);
}

export type ItemProps = PartProps<"div">;

/** One fact: a `Label` and its `Value`. */
export function Item(props: ItemProps): ReactElement {
  return usePart("div", item(), props);
}

export type LabelProps = PartProps<"dt">;

/** What the fact is called. */
export function Label(props: LabelProps): ReactElement {
  return usePart("dt", label(), props);
}

export type ValueProps = PartProps<"dd"> & VariantProps<typeof value>;

/** What the fact is; `mono` sets it in the code font, for a path, an address or an identifier. */
export function Value({ mono, ...rest }: ValueProps): ReactElement {
  return usePart("dd", value({ mono }), rest);
}
