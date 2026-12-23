import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { swatch } from "./swatch.variants.ts";

export type RootProps = PartProps<"span"> & VariantProps<typeof swatch>;

/**
 * A dot of the accent of the theme around it: wrap it in a `Theme` with other tokens to show another
 * accent. It is drawn, never read: the control it sits in carries the accent's name.
 */
export function Root({ size, ...rest }: RootProps): ReactElement {
  return usePart("span", swatch({ size }), rest, { "aria-hidden": true });
}
