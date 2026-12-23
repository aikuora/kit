import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { detail, label, root, unit, value } from "./stat.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * One figure a page reports, such as the actions of today: its `Label`, its `Value`, what explains
 * it in a `Detail`, and room after them for a small drawing of it, such as a `MiniChart`.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type LabelProps = PartProps<"span">;

/** What the figure is, above it. */
export function Label(props: LabelProps): ReactElement {
  return usePart("span", label(), props);
}

export type ValueProps = PartProps<"span">;

/** The figure itself, large; a `Unit` beside it says what it counts. */
export function Value(props: ValueProps): ReactElement {
  return usePart("span", value(), props);
}

export type UnitProps = PartProps<"span">;

/** The words beside the figure, smaller and quieter: "of 3 fully live". */
export function Unit(props: UnitProps): ReactElement {
  return usePart("span", unit(), props);
}

export type DetailProps = PartProps<"span">;

/** What explains the figure, under it: the period it covers, or what it leaves out. */
export function Detail(props: DetailProps): ReactElement {
  return usePart("span", detail(), props);
}
