import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { label, pre, root } from "./code-block.variants.ts";

export type RootProps = PartProps<"div">;

/** A block of code in its frame, with what it is above it. */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type LabelProps = PartProps<"p">;

/** What the code is, such as "TypeScript" or "Terminal". */
export function Label(props: LabelProps): ReactElement {
  return usePart("p", label(), props);
}

export type PreProps = PartProps<"pre"> & {
  /**
   * Breaks a line longer than the block inside it, anywhere, rather than scrolling it, for a value
   * read whole, such as a secret or a key.
   * @default false
   */
  wrap?: boolean;
};

/**
 * The code, in a `pre` holding a `code`: plain text, or the tokens a highlighter drew. It takes the
 * focus, so a keyboard can scroll a line longer than the block; with `wrap`, nothing scrolls, so it
 * leaves the focus alone.
 */
export function Pre({ wrap = false, ...props }: PreProps): ReactElement {
  return usePart("pre", pre({ wrap }), { tabIndex: wrap ? undefined : 0, ...props });
}
