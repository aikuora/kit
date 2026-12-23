import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";

import { boxIn, fanPaths, NARROW_WIDTH, treePaths } from "./geometry.ts";
import type { Paths } from "./geometry.ts";

export interface Geometry {
  width: number;
  height: number;
  narrow: boolean;
  paths: Paths;
}

export interface MapNodes {
  box: RefObject<HTMLDivElement | null>;
  source: RefObject<HTMLDivElement | null>;
  hub: RefObject<HTMLDivElement | null>;
  targets: RefObject<(HTMLElement | null)[]>;
}

/** The lines between the map's nodes, measured from where the nodes are drawn. */
function measure(nodes: MapNodes, count: number): Geometry | null {
  const [box, source, hub] = [nodes.box.current, nodes.source.current, nodes.hub.current];
  if (box === null || source === null || hub === null) {
    return null;
  }
  const origin = box.getBoundingClientRect();
  const targets = nodes.targets.current
    .slice(0, count)
    .flatMap((target) => (target === null ? [] : [boxIn(target, origin)]));
  const narrow = origin.width < NARROW_WIDTH;
  const lines = narrow ? treePaths : fanPaths;
  return {
    width: origin.width,
    height: origin.height,
    narrow,
    paths: lines(boxIn(source, origin), boxIn(hub, origin), targets),
  };
}

/**
 * The map's lines, measured again whenever the map or a node changes size or the fonts arrive, so
 * any words in the nodes fit; none until the map is drawn.
 */
export function useGeometry(nodes: MapNodes, count: number): Geometry | null {
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  useLayoutEffect(() => {
    const box = nodes.box.current;
    if (box === null) {
      return undefined;
    }
    const update = () => setGeometry(measure(nodes, count));
    update();
    const sizes = new ResizeObserver(update);
    sizes.observe(box);
    for (const target of nodes.targets.current) {
      if (target !== null) {
        sizes.observe(target);
      }
    }
    void document.fonts.ready.then(update);
    return () => sizes.disconnect();
  }, [nodes, count]);
  return geometry;
}

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

function watchMotion(onChange: () => void): () => void {
  const query = matchMedia(LESS_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the person lets things move; on a server, as if they did not, so nothing starts moving. */
export function useMotion(): boolean {
  return useSyncExternalStore(
    watchMotion,
    () => !matchMedia(LESS_MOTION).matches,
    () => false,
  );
}
