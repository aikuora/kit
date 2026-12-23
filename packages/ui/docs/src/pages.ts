import type { MDXContent } from "mdx/types";

import { LISTED } from "./listed.ts";
import type { Listed } from "./listed.ts";

export interface Page extends Listed {
  Content: MDXContent;
}

export interface Section {
  title: string;
  pages: readonly Page[];
}

// Each page's Markdown, in a folder of its own named by its slug; the start page's is `start`.
const contents = import.meta.glob<MDXContent>("../*/index.mdx", { eager: true, import: "default" });

function contentOf(slug: string): MDXContent {
  const content = contents[`../${slug || "start"}/index.mdx`];
  if (content === undefined) {
    throw new Error(`the documentation has no Markdown for the page ${slug}`);
  }
  return content;
}

export const SECTIONS: readonly Section[] = LISTED.map(({ title, pages }) => ({
  title,
  pages: pages.map((page) => ({ ...page, Content: contentOf(page.slug) })),
}));

export const PAGES: readonly Page[] = SECTIONS.flatMap((section) => section.pages);

export function pageOf(slug: string): Page | undefined {
  return PAGES.find((page) => page.slug === slug);
}
