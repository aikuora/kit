import type { ReactElement } from "react";

import { CloseGlyph, MenuGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { group, link, list, root, title } from "./nav-list.variants.ts";

export type RootProps = PartProps<"nav"> & {
  /** The navigation's name for a screen reader, such as "Documentation". */
  "aria-label": string;
};

/** A site's list of pages, in groups, the page the visitor is on marked. */
export function Root(props: RootProps): ReactElement {
  return usePart("nav", root(), props);
}

export type GroupProps = PartProps<"section">;

/** A group of links, under its `Title`. */
export function Group(props: GroupProps): ReactElement {
  return usePart("section", group(), props);
}

export type TitleProps = PartProps<"p">;

/** A group's title. */
export function Title(props: TitleProps): ReactElement {
  return usePart("p", title(), props);
}

export type ListProps = PartProps<"ul">;

/** The links of a group. */
export function List(props: ListProps): ReactElement {
  return usePart("ul", list(), props);
}

export type ItemProps = PartProps<"a"> & {
  /**
   * Marks the link of the page the visitor is on, for the eye and for a screen reader.
   * @default false
   */
  current?: boolean;
};

/** A link to a page. `render` draws it with a router's own link, which keeps the visit in the page. */
export function Item({ current = false, ...rest }: ItemProps): ReactElement {
  const anchor = usePart("a", link(), rest, { "aria-current": current ? "page" : undefined });
  return <li>{anchor}</li>;
}

export type ToggleProps = Omit<ButtonRootProps, "square" | "children"> & {
  /** Whether the list it opens is open: it then shows a cross that closes it. */
  open: boolean;
  /**
   * The button's name for a screen reader.
   * @default 'Menu'
   */
  "aria-label"?: string;
};

/**
 * The button that opens the list on a narrow screen, as a sheet: three bars, or a cross while it is
 * open. Give it `aria-controls` with the id of the `Root` it opens.
 */
export function Toggle({
  open,
  "aria-label": label = "Menu",
  variant = "secondary",
  size = "sm",
  ...rest
}: ToggleProps): ReactElement {
  return (
    <Button.Root
      {...rest}
      variant={variant}
      size={size}
      square
      aria-label={label}
      aria-expanded={open}
    >
      {open ? <CloseGlyph /> : <MenuGlyph />}
    </Button.Root>
  );
}
