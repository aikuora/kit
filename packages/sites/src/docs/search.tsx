import { Command, Kbd } from "@aikuora/ui";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { ReactElement } from "react";

import type { DocsSection } from "./sections.ts";

/** One result: a page, or a section of a page. */
interface Found {
  key: string;
  label: string;
  /** The page a section is on; none for a page itself. */
  page: string | null;
  href: string;
}

interface FoundGroup {
  value: string;
  items: Found[];
}

/** The search's index: each section of the site's pages, the pages first, their headings after. */
export function searchIndex(sections: readonly DocsSection[]): FoundGroup[] {
  return sections.map((section) => ({
    value: section.title,
    items: section.links.flatMap(({ label, href, headings = [] }) => [
      { key: href, label, page: null, href },
      ...headings.map((heading) => ({
        key: `${href}#${heading.id}`,
        label: heading.text,
        page: label,
        href: `${href}#${heading.id}`,
      })),
    ]),
  }));
}

const words = (found: unknown): string => {
  const { label, page } = found as Found;
  return page === null ? label : `${label} ${page}`;
};

function Results({ take }: { take: (found: Found) => void }): ReactElement {
  return (
    <Command.List>
      {(group: FoundGroup) => (
        <Command.Group key={group.value} items={group.items}>
          <Command.GroupLabel>{group.value}</Command.GroupLabel>
          <Command.Collection>
            {(found: Found) => (
              <Command.Item key={found.key} value={found} onClick={() => take(found)}>
                <Command.ItemLabel>{found.label}</Command.ItemLabel>
                {found.page === null ? null : <Command.ItemDetail>{found.page}</Command.ItemDetail>}
              </Command.Item>
            )}
          </Command.Collection>
        </Command.Group>
      )}
    </Command.List>
  );
}

/**
 * Where a visit from the search lands: the heading the address names, else the page's title, else
 * its main region. It takes the focus from a script only, so it is given `tabindex="-1"`, which the
 * layout's styles draw with no ring, since it is no control.
 */
function landingOf(hash: string | undefined): HTMLElement | null {
  const target =
    (hash === undefined ? null : document.getElementById(hash)) ??
    document.querySelector<HTMLElement>("main h1") ??
    document.querySelector<HTMLElement>("main");
  if (target !== null && !target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }
  return target;
}

/**
 * The site's search: a field in the header, and ⌘K or Ctrl+K anywhere, open a palette over the
 * pages and their headings, an index written when the site was built. Taking a result visits it.
 */
export function DocsSearch({ sections }: { sections: readonly DocsSection[] }): ReactElement {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const [index] = useState(() => searchIndex(sections));
  // A result taken moves the focus to where it leads as the palette closes: the section's heading,
  // or the page's title, never the page's main region, in which Base UI would focus the first link,
  // the pages' list's. Once it has closed the focus is set there again, so nothing else keeps it.
  const landing = useRef<HTMLElement | null>(null);
  const take = (found: Found) => {
    const [to = found.href, hash] = found.href.split("#");
    void navigate({ to, hash }).then(() => {
      landing.current = landingOf(hash);
      setOpen(false);
    });
  };
  const finalFocus = () => landing.current ?? true;
  const land = (opened: boolean) => {
    const target = landing.current;
    landing.current = null;
    if (!opened && target !== null) {
      // After the frame in which the dialog gives the focus back where it was when it opened.
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  };
  return (
    <Command.Root open={open} onOpenChange={setOpen} onOpenChangeComplete={land} shortcut="k">
      <Command.SearchTrigger size="sm">
        Search documentation<span aria-hidden="true">…</span>
      </Command.SearchTrigger>
      <Command.Popup
        label="Search the documentation"
        items={index}
        itemToStringValue={words}
        finalFocus={finalFocus}
      >
        <Command.Input
          aria-label="Search the documentation"
          placeholder="Search pages and sections"
        />
        <Command.Empty>No page or section matches.</Command.Empty>
        <Results take={take} />
        <Command.Footer>
          <span>
            <Kbd.Root size="sm">↑</Kbd.Root> <Kbd.Root size="sm">↓</Kbd.Root> to move
          </span>
          <span>
            <Kbd.Root size="sm">↵</Kbd.Root> to open
          </span>
          <span>
            <Kbd.Root size="sm">esc</Kbd.Root> to close
          </span>
        </Command.Footer>
      </Command.Popup>
    </Command.Root>
  );
}
