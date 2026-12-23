import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { brand, divider, item, name, nav, owner, root, tools } from "./app-bar.variants.ts";

export type RootProps = PartProps<"header">;

/**
 * The bar across the top of an app that governs one thing: who it is (`Brand`), its sections
 * (`Nav`), and what crosses every section (`Tools`). It stays at the top while the page scrolls.
 */
export function Root({ children, ...rest }: RootProps): ReactElement {
  const slots = root();
  return usePart("header", slots.bar(), rest, {
    children: <div className={slots.inner()}>{children}</div>,
  });
}

export type BrandProps = PartProps<"div">;

/** Who the app is and what it governs: a mark, a `Divider`, the `Owner` and the `Name`. */
export function Brand(props: BrandProps): ReactElement {
  return usePart("div", brand(), props);
}

export type DividerProps = Omit<PartProps<"span">, "children">;

/** A slanted rule between the mark and the names, drawn and never read. */
export function Divider(props: DividerProps): ReactElement {
  return usePart("span", divider(), props, { "aria-hidden": true });
}

export type OwnerProps = PartProps<"span">;

/**
 * Who owns what the app governs, before its `Name`, with a slash after it; a phone leaves it out,
 * since the name is what the person needs there.
 */
export function Owner({ children, ...rest }: OwnerProps): ReactElement {
  const slots = owner();
  return usePart("span", slots.root(), rest, {
    children: (
      <>
        <span className={slots.name()}>{children}</span>
        <span aria-hidden="true" className={slots.slash()}>
          /
        </span>
      </>
    ),
  });
}

export type NameProps = PartProps<"span">;

/** The name of what the app governs, such as a project. */
export function Name(props: NameProps): ReactElement {
  return usePart("span", name(), props);
}

export type NavProps = PartProps<"nav"> & {
  /** The navigation's name for a screen reader, such as "Sections". */
  "aria-label": string;
};

/** The sections, one `Item` each; on a narrow screen a line of its own that scrolls sideways. */
export function Nav(props: NavProps): ReactElement {
  return usePart("nav", nav(), props);
}

export type ItemProps = PartProps<"a"> & {
  /**
   * Marks the section the person is on, for the eye and for a screen reader.
   * @default false
   */
  current?: boolean;
};

/** A link to a section. `render` draws it with a router's own link. */
export function Item({ current = false, ...rest }: ItemProps): ReactElement {
  return usePart("a", item(), rest, { "aria-current": current ? "page" : undefined });
}

export type ToolsProps = PartProps<"div">;

/** What crosses every section, at the bar's end: a search, an inbox, the person's menu. */
export function Tools(props: ToolsProps): ReactElement {
  return usePart("div", tools(), props);
}
