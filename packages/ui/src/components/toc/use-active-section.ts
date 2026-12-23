import { useEffect, useState } from "react";

/** How far down the screen, under the header, a heading counts as the start of the section in view. */
const BAND = 0.45;

/** Of `headings`, the first inside the band under `offset`, else the last already scrolled past it. */
function inView(headings: readonly HTMLElement[], offset: number): string | null {
  const bottom = offset + innerHeight * BAND;
  const tops = headings.map(
    (heading) => [heading.id, heading.getBoundingClientRect().top] as const,
  );
  const inside = tops.find(([, top]) => top >= offset && top < bottom);
  const past = tops.findLast(([, top]) => top < offset);
  return inside?.[0] ?? past?.[0] ?? null;
}

/** Calls `ready` with the headings once every one of `ids` is in the document. */
function whenPresent(ids: readonly string[], ready: (headings: HTMLElement[]) => void): () => void {
  const find = () => ids.map((id) => document.getElementById(id));
  const found = find();
  if (found.every((heading) => heading !== null)) {
    ready(found as HTMLElement[]);
    return () => undefined;
  }
  // The page's content may come after its index, when a visit loads it.
  const watcher = new MutationObserver(() => {
    const now = find();
    if (now.every((heading) => heading !== null)) {
      watcher.disconnect();
      ready(now as HTMLElement[]);
    }
  });
  watcher.observe(document.body, { childList: true, subtree: true });
  return () => watcher.disconnect();
}

/**
 * The section in view, among the headings `ids` names. It is read again only when an
 * IntersectionObserver says a heading entered or left the band at the top of the screen, so nothing
 * runs while the page scrolls between two headings.
 */
export function useActiveSection(ids: readonly string[], offset: number): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    setActive(null);
    if (ids.length === 0) {
      return;
    }
    let observer: IntersectionObserver | undefined;
    const stop = whenPresent(ids, (headings) => {
      observer = new IntersectionObserver(() => setActive(inView(headings, offset)), {
        rootMargin: `-${offset}px 0px -${(1 - BAND) * 100}% 0px`,
      });
      for (const heading of headings) {
        observer.observe(heading);
      }
    });
    return () => {
      stop();
      observer?.disconnect();
    };
  }, [ids, offset]);
  return active;
}
