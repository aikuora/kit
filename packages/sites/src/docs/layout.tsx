import { ModeSwitch, NavList, ScrollArea, Theme } from "@aikuora/ui";
import type { TokenOverrides } from "@aikuora/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";

import { Shell } from "../shell/index.ts";
import type { LinkProps, ShellProps } from "../shell/index.ts";
import { MenuButton, useMenu } from "./menu.tsx";
import { useMode } from "./mode.ts";
import { PageIndex } from "./page-index.tsx";
import { PreviewMenu, PreviewProvider, usePreviewChoice } from "./preview.tsx";
import type { PreviewOptions } from "./preview.tsx";
import { DocsSearch } from "./search.tsx";
import { sameAddress } from "./sections.ts";
import type { DocsSection } from "./sections.ts";

export interface DocsLayoutProps {
  brand: ShellProps["brand"];
  /** The sidebar: each section of pages, in order, with each page's headings for its index. */
  sections: readonly DocsSection[];
  /** The themes and accents the header's selector offers every example. */
  preview: PreviewOptions;
  children?: ReactNode;
}

/**
 * A documentation site runs edge to edge: the sidebar, the page, and the page's index. The page is
 * as wide as the screen, so the header's row and the content reach its gutters.
 */
const TOKENS: TokenOverrides = { "--ui-page-width": "100vw" };

/** From a tablet up, the page sits closer to the screen's edges than the theme's own gutter. */
const EDGES = "sk:md:[--ui-gutter:var(--ui-space-5)]";

const GRID =
  "sk:md:grid sk:md:grid-cols-[11rem_minmax(0,1fr)] sk:md:gap-x-ui-6 sk:xl:grid-cols-[11rem_minmax(0,1fr)_10rem]";

/**
 * The pages' list: a sidebar that stays in view under the header on a wide screen; on a narrow one,
 * hidden until the header's menu button opens it as a sheet under the header. Either scrolls as a
 * `ScrollArea`, with no bar, fading at an edge with more beyond it.
 */
const SIDEBAR =
  "sk:hidden sk:md:sticky sk:md:top-[calc(var(--ui-nav-height)_+_var(--ui-space-6))] sk:md:block sk:md:max-h-[calc(100dvh_-_var(--ui-nav-height)_-_var(--ui-space-8))] sk:md:self-start sk:max-md:data-open:fixed sk:max-md:data-open:inset-x-0 sk:max-md:data-open:top-(--ui-nav-height) sk:max-md:data-open:bottom-0 sk:max-md:data-open:z-20 sk:max-md:data-open:block sk:max-md:data-open:bg-bg sk:max-md:data-open:px-(--ui-gutter) sk:max-md:data-open:pt-ui-4 sk:max-md:data-open:pb-ui-7";

/**
 * The page: one reading column, its prose, examples, code and tables all of one width and one left
 * edge, centred between the sidebar and the index; a wider screen widens the space around it.
 */
const COLUMN = "sk:w-full sk:min-w-0 sk:max-w-[46rem] sk:justify-self-center";

/**
 * The page's index, in view under the header, on a screen wide enough for a third column; a
 * `ScrollArea` too, for a page with more sections than the screen is tall.
 */
const INDEX =
  "sk:hidden sk:xl:sticky sk:xl:top-[calc(var(--ui-nav-height)_+_var(--ui-space-6))] sk:xl:block sk:xl:max-h-[calc(100dvh_-_var(--ui-nav-height)_-_var(--ui-space-8))] sk:xl:self-start";

/** The shell's link, drawn by the router so a visit to another page stays in the page. */
function RouterLink({ href, ...rest }: LinkProps): ReactElement {
  return <Link to={href} {...rest} />;
}

function Sections({ sections, pathname }: { sections: readonly DocsSection[]; pathname: string }) {
  return sections.map((section) => (
    <NavList.Group key={section.title}>
      <NavList.Title>{section.title}</NavList.Title>
      <NavList.List>
        {section.links.map(({ label, href }) => (
          <NavList.Item
            key={href}
            render={<RouterLink href={href} />}
            current={sameAddress(pathname, href)}
          >
            {label}
          </NavList.Item>
        ))}
      </NavList.List>
    </NavList.Group>
  ));
}

/**
 * The layout of an Aikuora documentation site: Aikuora's theme in the mode the header's one control
 * sets for the whole site, the shell with the search, the examples' theme and accent and the mode,
 * the pages' list as a sidebar (behind a menu button on a narrow screen), the page, and its index.
 * It draws with TanStack Router, which the site that uses it provides.
 */
export function DocsLayout({ brand, sections, preview, children }: DocsLayoutProps): ReactElement {
  const [mode, setMode] = useMode();
  const [chosen, choose] = usePreviewChoice(preview);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const menu = useMenu(pathname);
  return (
    <Theme name="aikuora" mode={mode} tokens={TOKENS}>
      <PreviewProvider preview={chosen}>
        <div className={EDGES}>
          <Shell
            brand={brand}
            link={RouterLink}
            actions={
              <>
                <DocsSearch sections={sections} />
                <PreviewMenu options={preview} preview={chosen} onChoose={choose} />
                <ModeSwitch.Root mode={mode} onModeChange={setMode} />
                <MenuButton menu={menu} />
              </>
            }
          >
            <div className={GRID}>
              <ScrollArea
                render={
                  <NavList.Root
                    id={menu.id}
                    aria-label="Documentation"
                    data-open={menu.open ? "" : undefined}
                    onKeyDown={menu.onKeyDown}
                  />
                }
                className={SIDEBAR}
              >
                <Sections sections={sections} pathname={pathname} />
              </ScrollArea>
              <div className={COLUMN}>{children}</div>
              <ScrollArea render={<aside />} className={INDEX}>
                <PageIndex sections={sections} pathname={pathname} />
              </ScrollArea>
            </div>
          </Shell>
        </div>
      </PreviewProvider>
    </Theme>
  );
}
