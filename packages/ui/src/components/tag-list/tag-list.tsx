import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { tagList } from "./tag-list.variants.ts";

const slots = tagList();

export type RootProps = PartProps<"ul">;

/**
 * The pieces of something, each a small tag: the data an action sends, the fields a form holds.
 * It is a list, so a screen reader says how many there are.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("ul", slots.root(), props);
}

export type ItemProps = PartProps<"li">;

/** One piece: its `Name`, and a `Hint` under it. */
export function Item(props: ItemProps): ReactElement {
  return usePart("li", slots.item(), props);
}

export type NameProps = PartProps<"span">;

/** What the piece is called. */
export function Name(props: NameProps): ReactElement {
  return usePart("span", slots.name(), props);
}

export type HintProps = PartProps<"span">;

/** What the piece holds, in a few words, under its name. */
export function Hint(props: HintProps): ReactElement {
  return usePart("span", slots.hint(), props);
}
