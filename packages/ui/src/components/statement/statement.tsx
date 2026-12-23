import { createContext, use } from "react";
import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { statement } from "./statement.variants.ts";

type Tone = NonNullable<VariantProps<typeof statement>["tone"]>;

/** The tone of the statement around an `Icon`, which draws in it. */
const StatementTone = createContext<Tone>("neutral");

export type RootProps = PartProps<"div"> & {
  /**
   * `waiting` for a fact a person should weigh, such as a change outside that cannot be taken back.
   * @default 'neutral'
   */
  tone?: Tone;
};

/**
 * One fact about something, said as a plain sentence after a round mark of its kind: what an action
 * changes, who confirms it, what it needs. Its `Title` says the fact, its `Description` what follows
 * from it.
 */
export function Root({ tone = "neutral", ...rest }: RootProps): ReactElement {
  const part = usePart("div", statement({ tone }).root(), rest);
  return <StatementTone value={tone}>{part}</StatementTone>;
}

export type IconProps = PartProps<"span">;

/** The round mark before the fact, holding a glyph of its kind; hidden from a screen reader. */
export function Icon(props: IconProps): ReactElement {
  const tone = use(StatementTone);
  return usePart("span", statement({ tone }).icon(), props, { "aria-hidden": true });
}

export type TitleProps = PartProps<"p">;

/** The fact, in one sentence. */
export function Title(props: TitleProps): ReactElement {
  return usePart("p", statement().title(), props);
}

export type DescriptionProps = PartProps<"p">;

/** What follows from the fact, quieter, under it. */
export function Description(props: DescriptionProps): ReactElement {
  return usePart("p", statement().description(), props);
}
