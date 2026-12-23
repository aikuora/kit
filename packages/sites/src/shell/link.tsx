import type { ComponentType, ReactElement, ReactNode } from "react";

/** What the shell draws a link with: an anchor's own props, so any router's link can stand in. */
export interface LinkProps {
  href: string;
  className?: string | undefined;
  "aria-current"?: "page" | undefined;
  children?: ReactNode;
}

export type LinkComponent = ComponentType<LinkProps>;

/** A link to a page of the site. */
export interface NavLink {
  label: string;
  href: string;
  /** Marks the link of the page the visitor is on. */
  current?: boolean;
}

/** The link the shell draws when the site gives none: a plain anchor. */
export function Anchor(props: LinkProps): ReactElement {
  return <a {...props} />;
}
