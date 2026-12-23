import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { brand, content, header, link, logo, name, root } from "./frame.variants.ts";

export type RootProps = PartProps<"div">;

/** A page: its `Header`, with the logo, above its `Content`, on the theme's ground. */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type HeaderProps = PartProps<"header">;

/** The strip across the top of the page. */
export function Header(props: HeaderProps): ReactElement {
  return usePart("header", header(), props);
}

export type LogoProps = PartProps<"div">;

/** The slot for the page's logo: whatever is placed in it is drawn in the theme's ink. */
export function Logo(props: LogoProps): ReactElement {
  return usePart("div", logo(), props);
}

export type ContentProps = PartProps<"main">;

/** The page's main content, centered at the theme's page width. */
export function Content(props: ContentProps): ReactElement {
  return usePart("main", content(), props);
}

export type BrandProps = PartProps<"a">;

/**
 * The link home in the header: the site's logo, if it has one, and its `Name`. `render` draws it
 * with a router's own link.
 */
export function Brand(props: BrandProps): ReactElement {
  return usePart("a", brand(), props);
}

export type NameProps = PartProps<"span"> & {
  /**
   * Set beside a logo: the logo is the product, the name the part of it the site is.
   * @default false
   */
  beside?: boolean;
};

/** The site's name, inside the `Brand`. */
export function Name({ beside = false, ...rest }: NameProps): ReactElement {
  return usePart("span", name({ beside }), rest);
}

export type LinkProps = PartProps<"a"> & {
  /**
   * Marks the link of the page the visitor is on.
   * @default false
   */
  current?: boolean;
};

/** A link of the header's navigation. `render` draws it with a router's own link. */
export function Link({ current = false, ...rest }: LinkProps): ReactElement {
  return usePart("a", link(), rest, { "aria-current": current ? "page" : undefined });
}
