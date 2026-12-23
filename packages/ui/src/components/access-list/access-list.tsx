import { createContext, use } from "react";
import type { ReactElement } from "react";

import { EyeOffGlyph, LockGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { accessList } from "./access-list.variants.ts";

/** Whether the party of the row around a part can read what the list is about. */
const Sees = createContext(false);

export type RootProps = PartProps<"ul">;

/**
 * Who can read something, such as a key once it is saved, each party on a row with its answer: a
 * list a person can check. A screen reader says each row's party, its detail and its answer.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("ul", accessList().root(), props);
}

export type ItemProps = PartProps<"li"> & {
  /**
   * Whether this party can read it: a held lock if so, an eye struck through if never.
   * @default false
   */
  sees?: boolean;
};

/** One party: its mark, then `Who`, its `Detail` and its `Answer`. */
export function Item({ sees = false, children, ...rest }: ItemProps): ReactElement {
  const slots = accessList({ sees });
  const part = usePart("li", slots.item(), rest, {
    "data-sees": sees,
    children: (
      <>
        <span aria-hidden="true" className={slots.mark()}>
          {sees ? <LockGlyph /> : <EyeOffGlyph />}
        </span>
        {children}
      </>
    ),
  });
  return <Sees value={sees}>{part}</Sees>;
}

export type WhoProps = PartProps<"span">;

/** The party: a person, a team, a service. */
export function Who(props: WhoProps): ReactElement {
  return usePart("span", accessList().who(), props);
}

export type DetailProps = PartProps<"span">;

/** Why the answer holds for this party, under its name. */
export function Detail(props: DetailProps): ReactElement {
  return usePart("span", accessList().detail(), props);
}

export type AnswerProps = PartProps<"span">;

/**
 * Whether the party can read it, in a word or a few, at the row's end: "Never" in the ink, so the
 * reassurance is what reads first, and the one who can, quieter.
 */
export function Answer(props: AnswerProps): ReactElement {
  const sees = use(Sees);
  return usePart("span", accessList({ sees }).answer(), props);
}
