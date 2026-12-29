import { DocsDocument, DocsLayout } from "@aikuora/sites/docs";
import { Locale } from "@aikuora/ui";
import { Wordmark } from "@aikuora/ui/themes/aikuora";
import { Outlet, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import headings from "virtual:docs-headings";

import { PREVIEW } from "../accents.ts";
import { SECTIONS } from "../pages.ts";
import styles from "../styles.css?url";

/** Aikuora's wordmark, with the name of the package beside it. */
const BRAND = { name: "UI", href: "/", logo: <Wordmark /> };

const sections = SECTIONS.map(({ title, pages }) => ({
  title,
  links: pages.map((page) => ({
    label: page.title,
    href: `/${page.slug}${page.slug ? "/" : ""}`,
    headings: headings[page.slug || "start"] ?? [],
  })),
}));

export const Route = createRootRoute({
  head: () => ({ links: [{ rel: "stylesheet", href: styles }] }),
  shellComponent: ({ children }: { children: ReactNode }) => (
    <DocsDocument>{children}</DocsDocument>
  ),
  component: () => (
    <Locale language="en">
      <DocsLayout brand={BRAND} sections={sections} preview={PREVIEW}>
        <Outlet />
      </DocsLayout>
    </Locale>
  ),
});
