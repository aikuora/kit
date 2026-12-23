import type { ReactElement } from "react";

import { SparkGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { agentTurn } from "./agent-turn.variants.ts";

const look = agentTurn();

export type RootProps = PartProps<"div">;

/**
 * An agent's turn in a conversation, such as an AI assistant's: its `Mark`, then its `Content`,
 * which holds its `Name` and everything the turn holds, words, a card asking for approval or a sign
 * that it is working, under one mark.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", look.root(), props);
}

export type MarkProps = PartProps<"span">;

/**
 * The agent's round mark in the accent, a spark unless you give it another glyph. It is hidden from
 * a screen reader, since the `Name` beside it says who speaks.
 */
export function Mark({ children, ...rest }: MarkProps): ReactElement {
  return usePart("span", look.mark(), rest, {
    "aria-hidden": true,
    children: children ?? <SparkGlyph />,
  });
}

export type ContentProps = PartProps<"div">;

/** The turn's column, beside its mark: its `Name`, then each piece of the turn under the last. */
export function Content(props: ContentProps): ReactElement {
  return usePart("div", look.content(), props);
}

export type NameProps = PartProps<"span">;

/** Who speaks, quietly, such as "Assistant". */
export function Name(props: NameProps): ReactElement {
  return usePart("span", look.name(), props);
}

export type TextProps = PartProps<"p">;

/** What the agent said, kept as it was written, line breaks included. */
export function Text(props: TextProps): ReactElement {
  return usePart("p", look.text(), props);
}
