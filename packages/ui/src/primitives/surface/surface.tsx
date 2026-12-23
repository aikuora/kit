import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { surface } from "./surface.variants.ts";

export type SurfaceProps = PartProps<"div"> & VariantProps<typeof surface>;

/** A region lifted off the ground by one fill step. */
export function Surface({ tone, padding, ...rest }: SurfaceProps): ReactElement {
  return usePart("div", surface({ tone, padding }), rest);
}
