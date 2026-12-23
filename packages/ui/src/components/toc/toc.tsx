import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import type { MouseEvent, ReactElement } from "react";

import { cn } from "../../utils/cn.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { link, list, root, title } from "./toc.variants.ts";
import { useActiveSection } from "./use-active-section.ts";

interface TocState {
  active: string | null;
  register: (id: string) => () => void;
}

const TocContext = createContext<TocState>({ active: null, register: () => () => undefined });

export type RootProps = PartProps<"nav"> & {
  /**
   * The index's name for a screen reader.
   * @default 'On this page'
   */
  "aria-label"?: string;
  /**
   * How much of the top of the screen a header covers, in pixels: a section under it is not in view.
   * @default 0
   */
  offset?: number;
};

/**
 * The index of a page: a link to each of its sections, the section in view marked as you scroll. It
 * watches the sections' headings through an IntersectionObserver, never the scrolling itself.
 */
export function Root({
  offset = 0,
  "aria-label": label = "On this page",
  ...rest
}: RootProps): ReactElement {
  const [ids, setIds] = useState<readonly string[]>([]);
  const register = useCallback((id: string) => {
    setIds((current) => [...current, id]);
    return () => setIds((current) => current.filter((other) => other !== id));
  }, []);
  const active = useActiveSection(ids, offset);
  const state = useMemo(() => ({ active, register }), [active, register]);
  const element = usePart("nav", root(), rest, { "aria-label": label });
  return <TocContext value={state}>{element}</TocContext>;
}

export type TitleProps = PartProps<"p">;

/** The index's heading, as it is seen; the index's name is its `aria-label`. */
export function Title(props: TitleProps): ReactElement {
  return usePart("p", title(), props);
}

export type ListProps = PartProps<"ol">;

/** The links, in the page's order. */
export function List(props: ListProps): ReactElement {
  return usePart("ol", list(), props);
}

export type ItemProps = Omit<PartProps<"a">, "href"> & {
  /** The `id` of the section's heading. */
  id: string;
  /**
   * The heading's level: a third level is set in under the second.
   * @default 2
   */
  level?: 2 | 3;
};

/** Moves to a section, as a link to it would, and gives its heading the focus. */
function visit(event: MouseEvent<HTMLAnchorElement>, id: string): void {
  const heading = document.getElementById(id);
  if (heading === null || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  if (!heading.hasAttribute("tabindex")) {
    heading.setAttribute("tabindex", "-1");
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  heading.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
  history.pushState(history.state, "", `#${id}`);
}

/** A link to one section, marked `aria-current="location"` while that section is in view. */
export function Item({
  id,
  level,
  className,
  onClick,
  children,
  ...rest
}: ItemProps): ReactElement {
  const { active, register } = use(TocContext);
  useEffect(() => register(id), [id, register]);
  return (
    <li>
      <a
        {...rest}
        href={`#${id}`}
        aria-current={active === id ? "location" : undefined}
        className={cn(link({ level }), className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            visit(event, id);
          }
        }}
      >
        {children}
      </a>
    </li>
  );
}
