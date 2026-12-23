/** A heading of a page: what the page index and the search list. */
export interface DocsHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** A section of the site's pages, as the sidebar lists them. */
export interface DocsSection {
  title: string;
  links: readonly { label: string; href: string; headings?: readonly DocsHeading[] }[];
}

/** The same address, with or without its last slash. */
export const sameAddress = (a: string, b: string): boolean =>
  a.replace(/\/$/, "") === b.replace(/\/$/, "");
