import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { quote } from "./quote.variants.ts";

const slots = quote();

export type RootProps = PartProps<"figure">;

/**
 * Words someone else wrote, shown exactly as they wrote them and never as the page's own: a
 * `figure` that holds the `Text` and its `Source`, so the person knows who said it.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("figure", slots.root(), props);
}

export type TextProps = PartProps<"blockquote">;

/** The words quoted, between quotation marks. */
export function Text(props: TextProps): ReactElement {
  return usePart("blockquote", slots.text(), props);
}

export type SourceProps = PartProps<"figcaption">;

/** Who wrote the words, and how they are shown. */
export function Source(props: SourceProps): ReactElement {
  return usePart("figcaption", slots.source(), props);
}
