import { createContext, use } from "react";
import type { ReactElement, ReactNode } from "react";
import type { VariantProps } from "tailwind-variants";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { itemList, mark } from "./item-list.variants.ts";

/** Whether the parts are inside a `Choice`: a button holds words alone, so no part draws a block. */
const InChoice = createContext(false);

export type RootProps = PartProps<"ul"> & {
  /**
   * Leaves out the space over the first row and under the last, for a list in a card or a section
   * that sets its own.
   * @default false
   */
  flush?: boolean;
};

/**
 * A list of things one to a row, such as the apps that sign people in or the actions an agent may
 * take: each `Item` a mark, a name, a detail line and an action. With no item, draw an `Empty` in
 * its place. It says its role of a list, which Safari drops from a list drawn without bullets, so
 * a screen reader still counts its rows.
 */
export function Root({ flush = false, ...rest }: RootProps): ReactElement {
  return usePart("ul", itemList().root(), rest, {
    role: "list",
    "data-flush": flush ? "" : undefined,
  });
}

export type ItemProps = PartProps<"li">;

/** One row: its `Mark`, its `Content`, then its `Action`. */
export function Item(props: ItemProps): ReactElement {
  return usePart("li", itemList().item(), props);
}

export type ChoiceProps = PartProps<"button">;

/**
 * A row to choose, one of a few ways to go on: its `Mark` and its `Content`, then a chevron, all of
 * it one button. `render` draws it as a link, for a choice that is a page of its own.
 */
export function Choice({ children, ...rest }: ChoiceProps): ReactElement {
  const slots = itemList();
  // An `a` that `render` draws has no use for a button's type.
  const type = rest.render === undefined ? { type: rest.type ?? "button" } : {};
  const press = usePart("button", slots.press(), rest, {
    ...type,
    children: (
      <InChoice value={true}>
        {children}
        <ChevronRightGlyph />
      </InChoice>
    ),
  });
  return <li className={slots.choice()}>{press}</li>;
}

export type MarkProps = PartProps<"span"> & VariantProps<typeof mark>;

/**
 * What the row is, as a glyph or a letter on a small tile, an edge alone unless `look` says
 * otherwise. It is hidden from a screen reader, since the row's `Name` says what it is.
 */
export function Mark({ shape, size, look, ...rest }: MarkProps): ReactElement {
  return usePart("span", mark({ shape, size, look }), rest, { "aria-hidden": true });
}

export type ContentProps = PartProps<"div">;

/** The row's words in one column: its `Name`, then its `Detail`. */
export function Content(props: ContentProps): ReactElement {
  return usePart(use(InChoice) ? "span" : "div", itemList().content(), props);
}

export type NameProps = PartProps<"span"> & {
  /**
   * An identifier, such as an app's client id: set in the code font, and broken anywhere so a long
   * one stays whole on a phone.
   * @default false
   */
  mono?: boolean;
};

/** What the row is: a name in the ink, or an identifier with `mono`. */
export function Name({ mono = false, ...rest }: NameProps): ReactElement {
  return usePart("span", itemList({ mono }).name(), rest);
}

export type DetailProps = PartProps<"span">;

/** What else there is to know, under the name, such as who added it and when. */
export function Detail(props: DetailProps): ReactElement {
  return usePart("span", itemList().detail(), props);
}

export type ActionProps = PartProps<"div">;

/**
 * What can be done with the row, at its end, such as a button that removes it, or a word about it,
 * such as "Blocked". A button that hides its words on a phone keeps an `aria-label`.
 */
export function Action(props: ActionProps): ReactElement {
  return usePart("div", itemList().action(), props);
}

export type EmptyProps = PartProps<"div"> & {
  /** A glyph before the words, of what the list would hold. */
  icon?: ReactNode;
};

/**
 * Drawn in place of the list while it has no item: why, and what that means, inside an edge of the
 * rule, after the `icon`.
 */
export function Empty({ icon, children, ...rest }: EmptyProps): ReactElement {
  const slots = itemList();
  return usePart("div", slots.empty(), rest, {
    children: (
      <>
        {icon === undefined ? null : (
          <span aria-hidden="true" className={slots.emptyIcon()}>
            {icon}
          </span>
        )}
        <p className={slots.emptyText()}>{children}</p>
      </>
    ),
  });
}
