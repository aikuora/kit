import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { code, heading, item, link, list, paragraph, root, strong } from "./prose.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * Long-form text, such as a page drawn from Markdown: each element it holds is one of its parts, and
 * the first paragraph under its title is the page's lead.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type HeadingProps = PartProps<"h2"> & {
  /**
   * The heading's level, from the page's title, 1, to a subsection's, 3.
   * @default 2
   */
  level?: 1 | 2 | 3;
};

/** A heading, drawn as its level's element: `h1`, `h2` or `h3`. */
export function Heading({ level = 2, ...rest }: HeadingProps): ReactElement {
  return usePart(`h${level}`, heading({ level }), rest);
}

export type ParagraphProps = PartProps<"p">;

export function Paragraph(props: ParagraphProps): ReactElement {
  return usePart("p", paragraph(), props);
}

export type ListProps = PartProps<"ul"> & VariantProps<typeof list>;

/** A list: bulleted, or numbered when `ordered`, drawn as `ul` or `ol`. */
export function List({ ordered, ...rest }: ListProps): ReactElement {
  return usePart(ordered === true ? "ol" : "ul", list({ ordered }), rest);
}

export type ItemProps = PartProps<"li">;

export function Item(props: ItemProps): ReactElement {
  return usePart("li", item(), props);
}

export type StrongProps = PartProps<"strong">;

export function Strong(props: StrongProps): ReactElement {
  return usePart("strong", strong(), props);
}

export type LinkProps = PartProps<"a">;

/** A link in the text; `render` draws it with a router's own link. */
export function Link(props: LinkProps): ReactElement {
  return usePart("a", link(), props);
}

export type CodeProps = PartProps<"code">;

/** Code within a sentence, such as a prop's name. */
export function Code(props: CodeProps): ReactElement {
  return usePart("code", code(), props);
}
