import { useEffect, useState } from "react";
import type { RefObject } from "react";

/** The room a chart has to draw in and the size of the type it writes with, in pixels. */
export interface ChartBox {
  width: number;
  height: number;
  font: number;
}

/**
 * The geometry of a chart, which its code computes with as numbers: the share of a category's band
 * a bar leaves empty, in a chart and in a mini chart, so bars stand wider than the room between
 * them; the room between the parts of a stack and between a whole's parts; the thickness of a ring;
 * and the radius of a marker's dot, of its ring around it and of a scatter's point.
 */
export const CHART = {
  bandGap: 0.3,
  miniBandGap: 0.25,
  stackGap: 1,
  segmentGap: 2,
  ring: 16,
  marker: 4,
  markerRing: 4,
  point: 3,
} as const;

// What a chart draws at before it is laid out, on a server or where nothing is laid out, until it
// measures the room it has: a chart's usual size, and the size of the theme's smallest type.
const UNMEASURED: ChartBox = { width: 480, height: 128, font: 13 };

/**
 * The room the element of `ref` has and the size of its type, measured as the browser lays it out
 * and again each time it changes, since a chart draws in real pixels, so its text keeps its shape
 * at any width.
 *
 * Decision: measured, and not drawn in a stretched view box with each position as an inline style,
 * because a stretched box bends text and an app whose content policy refuses inline styles would
 * drop the positions.
 */
export function useChartBox(ref: RefObject<Element | null>): ChartBox {
  const [box, setBox] = useState(UNMEASURED);
  useEffect(() => {
    const element = ref.current;
    if (element === null || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setBox({ width, height, font: Number.parseFloat(getComputedStyle(element).fontSize) });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return box;
}
