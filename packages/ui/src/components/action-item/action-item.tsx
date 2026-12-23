import { Children } from "react";
import type { ReactElement } from "react";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import * as look from "./action-item.variants.ts";

export type RootProps = PartProps<"article"> & {
  /**
   * Settled: drawn quieter, as what is already done.
   * @default false
   */
  done?: boolean;
  /**
   * The action always under the words, for a narrow place such as a sheet.
   * @default false
   */
  stacked?: boolean;
};

/**
 * One thing that needs the person, with the one action that settles it: what it is about
 * (`Media`), what is asked (`Title`), why it matters (`Description`), where it lives (`Context`)
 * and its `Actions`. The same item sits in an inbox and on a page that sums things up.
 */
export function Root({ done = false, stacked = false, ...rest }: RootProps): ReactElement {
  return usePart("article", look.root(), rest, {
    "data-done": done ? "" : undefined,
    "data-stacked": stacked ? "" : undefined,
  });
}

export type MediaProps = PartProps<"div">;

/** What the item is about, such as the tile of a system with its status on the corner. */
export function Media(props: MediaProps): ReactElement {
  return usePart("div", look.media(), props);
}

export type ContentProps = PartProps<"div">;

/** The item's words in one column: its `Title`, `Description` and `Context`. */
export function Content(props: ContentProps): ReactElement {
  return usePart("div", look.content(), props);
}

export type TitleProps = PartProps<"h3">;

/** What is asked, in a line. `render` sets the heading's level the page needs. */
export function Title(props: TitleProps): ReactElement {
  return usePart("h3", look.title(), props);
}

export type DescriptionProps = PartProps<"p">;

/** Why it matters, or what happens until it is settled. */
export function Description(props: DescriptionProps): ReactElement {
  return usePart("p", look.description(), props);
}

export type ContextProps = PartProps<"div">;

/**
 * Where the item lives, one place inside the next, such as "Systems › Calendar › Since 10:03": each
 * child a place, a chevron drawn between each two.
 */
export function Context({ children, ...rest }: ContextProps): ReactElement {
  const slots = look.context();
  const places = Children.toArray(children);
  return usePart("div", slots.root(), rest, {
    children: places.map((place, index) => (
      <span key={index} className={slots.place()}>
        {index > 0 ? <ChevronRightGlyph className={slots.chevron()} /> : null}
        {place}
      </span>
    )),
  });
}

export type ActionsProps = PartProps<"div">;

/** The action that settles the item: beside the words on a wide screen, under them on a phone. */
export function Actions(props: ActionsProps): ReactElement {
  return usePart("div", look.actions(), props);
}
