import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { stack } from "./stack.variants.ts";

export type StackProps = PartProps<"div"> & VariantProps<typeof stack>;

/** Children in a line, a column or a row, a theme step apart. */
export function Stack({ direction, gap, align, ...rest }: StackProps): ReactElement {
  return usePart("div", stack({ direction, gap, align }), rest);
}
