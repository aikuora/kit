import { useCallback, useEffect, useRef } from "react";
import type { ReactElement, Ref } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { scrollArea } from "./scroll-area.variants.ts";

export type ScrollAreaProps = PartProps<"div">;

/** How far from an edge still counts as at it, for a scroll position that lands between pixels. */
const SLACK = 1;

/** Marks which edges have more content beyond them, for the fade each draws. */
function markEdges(area: HTMLElement): void {
  area.toggleAttribute("data-overflow-top", area.scrollTop > SLACK);
  area.toggleAttribute(
    "data-overflow-bottom",
    area.scrollTop + area.clientHeight < area.scrollHeight - SLACK,
  );
}

/** Scrolls the region, never the page, so its current item, the `[aria-current]` one, is in view. */
function showCurrent(area: HTMLElement, smooth: boolean): void {
  const current = area.querySelector("[aria-current]:not([aria-current=false])");
  if (current === null || area.scrollHeight <= area.clientHeight) {
    return;
  }
  const room = area.getBoundingClientRect();
  const item = current.getBoundingClientRect();
  const fade = Number.parseFloat(getComputedStyle(area).getPropertyValue("--ui-space-6")) || 0;
  const above = item.top - room.top - fade;
  const below = item.bottom - room.bottom + fade;
  const by = above < 0 ? above : below > 0 ? below : 0;
  if (by !== 0) {
    const still = !smooth || matchMedia("(prefers-reduced-motion: reduce)").matches;
    area.scrollBy({ top: by, behavior: still ? "auto" : "smooth" });
  }
}

/** Keeps the edges marked and the current item in view, as the region scrolls, resizes or changes. */
function useWatch(area: { current: HTMLElement | null }): void {
  useEffect(() => {
    const element = area.current;
    if (element === null) {
      return undefined;
    }
    const mark = () => markEdges(element);
    showCurrent(element, false);
    mark();
    element.addEventListener("scroll", mark, { passive: true });
    const sizes = new ResizeObserver(mark);
    sizes.observe(element);
    for (const child of element.children) {
      sizes.observe(child);
    }
    const changes = new MutationObserver(() => {
      showCurrent(element, true);
      mark();
    });
    changes.observe(element, { subtree: true, childList: true, attributeFilter: ["aria-current"] });
    return () => {
      element.removeEventListener("scroll", mark);
      sizes.disconnect();
      changes.disconnect();
    };
  }, [area]);
}

/**
 * A region that scrolls with no bar drawn, fading at an edge while there is more beyond it, and
 * keeping its current item, the one marked `aria-current`, in view. `render` draws it as the
 * element that scrolls, such as a site's list of pages.
 */
export function ScrollArea({ ref, ...rest }: ScrollAreaProps): ReactElement {
  const own = useRef<HTMLElement | null>(null);
  useWatch(own);
  const both = useCallback(
    (element: HTMLElement | null) => {
      own.current = element;
      if (typeof ref === "function") {
        (ref as (node: Element | null) => void)(element);
      } else if (ref !== null && ref !== undefined) {
        (ref as { current: Element | null }).current = element;
      }
    },
    [ref],
  );
  return usePart("div", scrollArea(), { ...rest, ref: both as Ref<Element> });
}
