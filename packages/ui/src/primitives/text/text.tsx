import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { text } from "./text.variants.ts";

export type TextProps = PartProps<"p"> & VariantProps<typeof text>;

/** A run of text at one of the theme's sizes, in its ink or its muted ink. */
export function Text({ size, tone, family, weight, ...rest }: TextProps): ReactElement {
  return usePart("p", text({ size, tone, family, weight }), rest);
}
