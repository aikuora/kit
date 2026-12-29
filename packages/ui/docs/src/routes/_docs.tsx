import { DocsLayout } from "@aikuora/sites/docs";
import { Wordmark } from "@aikuora/ui/themes/aikuora";
import { Outlet, createFileRoute } from "@tanstack/react-router";

import headings from "virtual:docs-headings";

import { PREVIEW } from "../accents.ts";
import { SECTIONS } from "../pages.ts";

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

/** The documentation's frame, around every page but the screens an example shows whole. */
export const Route = createFileRoute("/_docs")({
  component: () => (
    <DocsLayout brand={BRAND} sections={sections} preview={PREVIEW}>
      <Outlet />
    </DocsLayout>
  ),
});
