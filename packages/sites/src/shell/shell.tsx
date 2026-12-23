import { Frame } from "@aikuora/ui";
import type { ReactElement, ReactNode } from "react";

import { Anchor } from "./link.tsx";
import type { LinkComponent, NavLink } from "./link.tsx";

export interface ShellProps {
  /** The site's name, where it leads and, if it has one, its logo. */
  brand: { name: string; href: string; logo?: ReactNode };
  /** The header's navigation. */
  links?: readonly NavLink[];
  /** Controls at the header's end. */
  actions?: ReactNode;
  /** Draws each link; an anchor unless the site's router gives its own. */
  link?: LinkComponent;
  children?: ReactNode;
}

/** The header stays at the top on the page's own ground, with no band, border or shadow. */
const HEADER = "sk:sticky sk:top-0 sk:z-30 sk:bg-bg";

/** The header's row is as wide as the page's content, so its ends line up with the page's. */
const ROW =
  "sk:mx-auto sk:flex sk:w-full sk:max-w-[calc(var(--ui-page-width)_-_2*var(--ui-gutter))] sk:items-center sk:gap-ui-3 sk:md:gap-ui-5";

/**
 * The frame every Aikuora site shares: a header with the site's name, its navigation and its
 * controls, above the page. Plain React: the site passes its links, and the component that draws
 * them when its router has one.
 */
export function Shell({
  brand,
  links = [],
  actions,
  link: Link = Anchor,
  children,
}: ShellProps): ReactElement {
  return (
    <Frame.Root>
      <Frame.Header className={HEADER}>
        <div className={ROW}>
          <Frame.Logo>
            <Frame.Brand render={<Link href={brand.href} />}>
              {brand.logo}
              <Frame.Name beside={brand.logo !== undefined}>{brand.name}</Frame.Name>
            </Frame.Brand>
          </Frame.Logo>
          {links.length === 0 ? null : (
            <nav aria-label="Main">
              <ul className="sk:m-0 sk:flex sk:list-none sk:gap-ui-4 sk:p-0">
                {links.map(({ label, href, current }) => (
                  <li key={href}>
                    <Frame.Link render={<Link href={href} />} current={current === true}>
                      {label}
                    </Frame.Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="sk:ml-auto sk:flex sk:items-center sk:gap-1.5 sk:md:gap-ui-2">
            {actions}
          </div>
        </div>
      </Frame.Header>
      <Frame.Content>{children}</Frame.Content>
    </Frame.Root>
  );
}
