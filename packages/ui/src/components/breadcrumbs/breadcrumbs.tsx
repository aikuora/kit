import type { ReactElement } from "react";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { item, root } from "./breadcrumbs.variants.ts";

export type RootProps = PartProps<"nav"> & {
  /**
   * The navigation's name for a screen reader.
   * @default 'Breadcrumb'
   */
  "aria-label"?: string;
};

/** Where a page sits: the places above it, one `Item` each, from the outermost to the page. */
export function Root({
  "aria-label": label = "Breadcrumb",
  children,
  ...rest
}: RootProps): ReactElement {
  const slots = root();
  return usePart("nav", slots.nav(), rest, {
    "aria-label": label,
    children: <ol className={slots.list()}>{children}</ol>,
  });
}

export type ItemProps = PartProps<"a"> & {
  /**
   * Marks the item as the page the person is on, drawn in the ink and not as a link. Unset, an item
   * with neither `href` nor `render` is the current page.
   */
  current?: boolean;
};

/**
 * One place, after a chevron: a link, or the current page in the ink. `render` draws the link with a
 * router's own link, which keeps the visit in the page.
 */
export function Item({ current, ...rest }: ItemProps): ReactElement {
  const slots = item();
  const here = current ?? (rest.href === undefined && rest.render === undefined);
  const place = here
    ? usePart("span", slots.current(), rest as PartProps<"span">, { "aria-current": "page" })
    : usePart("a", slots.link(), rest);
  return (
    <li className={slots.root()}>
      <ChevronRightGlyph className={slots.chevron()} />
      {place}
    </li>
  );
}
