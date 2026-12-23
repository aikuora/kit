import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { body, header, link, meta, root, title } from "./panel.variants.ts";

export type RootProps = PartProps<"section"> & VariantProps<typeof root>;

/**
 * A region of a page, the unit a page is composed of: a small `Header` with its `Title`, a figure or
 * state (`Meta`) and a `Link` onward, then its `Body`. `tone` lifts it on the base surface, sinks it
 * into the ground, or leaves it plain.
 */
export function Root({ tone, ...rest }: RootProps): ReactElement {
  return usePart("section", root({ tone }), rest);
}

export type HeaderProps = PartProps<"div">;

/** The panel's head: its title, what is beside it, and the link at its end. */
export function Header(props: HeaderProps): ReactElement {
  return usePart("div", header(), props);
}

export type TitleProps = PartProps<"h2">;

/** The panel's name, small, as a page's heading at the second level. */
export function Title(props: TitleProps): ReactElement {
  return usePart("h2", title(), props);
}

export type MetaProps = PartProps<"span">;

/** A figure or a state beside the title, such as "2 organizations"; a phone leaves it out. */
export function Meta(props: MetaProps): ReactElement {
  return usePart("span", meta(), props);
}

export type LinkProps = PartProps<"a">;

/** The way to the whole of what the panel sums up, with a chevron. `render` draws a router's link. */
export function Link({ children, ...rest }: LinkProps): ReactElement {
  const slots = link();
  return usePart("a", slots.root(), rest, {
    children: (
      <>
        {children}
        <ChevronRightGlyph className={slots.glyph()} />
      </>
    ),
  });
}

export type BodyProps = PartProps<"div">;

/** What the panel holds. */
export function Body(props: BodyProps): ReactElement {
  return usePart("div", body(), props);
}
