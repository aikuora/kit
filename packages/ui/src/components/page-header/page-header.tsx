import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { actions, eyebrow, lead, root, title } from "./page-header.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * A page's head: an `Eyebrow` with when or what it is about, its `Title` saying the page's state in
 * one sentence, the `Lead` that says what the page is for, and its `Actions`.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type EyebrowProps = PartProps<"div">;

/** What the page is about, or when, above its title: a status mark and a few words. */
export function Eyebrow(props: EyebrowProps): ReactElement {
  return usePart("div", eyebrow(), props);
}

export type TitleProps = PartProps<"h1">;

/** The page's title, its one `h1`: the page's state said as a plain sentence. */
export function Title(props: TitleProps): ReactElement {
  return usePart("h1", title(), props);
}

export type LeadProps = PartProps<"p">;

/** What the page is for, or what the title means, under it. */
export function Lead(props: LeadProps): ReactElement {
  return usePart("p", lead(), props);
}

export type ActionsProps = PartProps<"div">;

/** The page's actions: beside its words on a wide screen, under them on a narrow one. */
export function Actions(props: ActionsProps): ReactElement {
  return usePart("div", actions(), props);
}
