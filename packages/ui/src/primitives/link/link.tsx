import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { link } from "./link.variants.ts";

export type LinkProps = PartProps<"a">;

/**
 * Words that lead somewhere, in the type of the text around them. `render` draws them as a router's
 * own link, or as a `button` when they act on the page instead of leading out of it.
 */
export function Link(props: LinkProps): ReactElement {
  return usePart("a", link(), props);
}
