import { Toc } from "@aikuora/ui";
import type { ReactElement } from "react";

import { sameAddress } from "./sections.ts";
import type { DocsSection } from "./sections.ts";

/** How much of the top of the screen the header covers, and a little room under it. */
const UNDER_HEADER = 80;

/** "On this page": the index of the page's second and third level headings, the one in view marked. */
export function PageIndex({
  sections,
  pathname,
}: {
  sections: readonly DocsSection[];
  pathname: string;
}): ReactElement | null {
  const page = sections
    .flatMap((section) => section.links)
    .find((link) => sameAddress(link.href, pathname));
  const headings = page?.headings ?? [];
  if (headings.length === 0) {
    return null;
  }
  return (
    <Toc.Root key={pathname} offset={UNDER_HEADER}>
      <Toc.Title>On this page</Toc.Title>
      <Toc.List>
        {headings.map((heading) => (
          <Toc.Item key={heading.id} id={heading.id} level={heading.level}>
            {heading.text}
          </Toc.Item>
        ))}
      </Toc.List>
    </Toc.Root>
  );
}
