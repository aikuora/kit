import type { ReactElement } from "react";

import { CHART } from "./box.ts";

/**
 * The fill and the stroke of each series by its place, each one of the theme's four chart colors,
 * and in forced colors the window's text, since there a color of its own says nothing. Each class
 * is written whole, since Tailwind finds only the classes written in the source.
 */
export const seriesFill = [
  "ak:fill-chart-1 ak:forced-colors:fill-current",
  "ak:fill-chart-2 ak:forced-colors:fill-current",
  "ak:fill-chart-3 ak:forced-colors:fill-current",
  "ak:fill-chart-4 ak:forced-colors:fill-current",
] as const;

export const seriesStroke = [
  "ak:stroke-chart-1 ak:forced-colors:stroke-current",
  "ak:stroke-chart-2 ak:forced-colors:stroke-current",
  "ak:stroke-chart-3 ak:forced-colors:stroke-current",
  "ak:stroke-chart-4 ak:forced-colors:stroke-current",
] as const;

/**
 * The fill of what steps back so the one that matters stands out, such as the days beside today in
 * a bar chart of one series: the dim line, at 3:1 on the ground as a mark must be.
 */
export const restFill = "ak:fill-line-dim ak:forced-colors:fill-current";

/** The light fill a series lays under its line or inside its shape, so what is behind still shows. */
export const seriesArea = [
  "ak:fill-chart-1/13 ak:forced-colors:fill-none",
  "ak:fill-chart-2/13 ak:forced-colors:fill-none",
  "ak:fill-chart-3/13 ak:forced-colors:fill-none",
  "ak:fill-chart-4/13 ak:forced-colors:fill-none",
] as const;

/** The place of the series at `index`, of the four a chart has. */
export function step(index: number): 0 | 1 | 2 | 3 {
  return Math.min(index, 3) as 0 | 1 | 2 | 3;
}

/** A chart's line: as thin as a stroke of the type, its joints and ends round. */
export const lineStroke =
  "ak:fill-none ak:[stroke-width:1.5px] ak:[stroke-linejoin:round] ak:[stroke-linecap:round]";

/** What an axis writes: its values in the code font, small and muted. */
export const axisText = "ak:fill-muted ak:font-code ak:text-meta ak:forced-colors:fill-current";

/** What an axis writes for the category that matters, in the ink. */
export const markedText = "ak:fill-ink ak:font-code ak:text-meta ak:forced-colors:fill-current";

/** A guide at a round value of an axis, dotted, and the base line at zero, solid. */
export const guideLine = "ak:stroke-rule ak:[stroke-dasharray:2px_4px]";
export const baseLine = "ak:stroke-line-dim";

/** The marker of what matters: a dot of the first series in a ring of its faint tint. */
export function Marker({ x, y }: { x: number; y: number }): ReactElement {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={CHART.marker + CHART.markerRing}
        className="ak:fill-chart-1/15 ak:forced-colors:hidden"
      />
      <circle cx={x} cy={y} r={CHART.marker} className={seriesFill[0]} />
    </g>
  );
}

/**
 * The fill of a cell that held something, by its share of the busiest, in four levels of one hue
 * from the first, the least, to the fourth, the most, so the busy cells read at a glance as more
 * of one thing and each level stands at 3:1 on the ground. In forced colors a cell keeps its edge,
 * since its fill goes. Each class is written whole, since Tailwind finds only the classes written
 * in the source.
 */
export function busyFill(share: number): string {
  const edge = "ak:forced-colors:border ak:forced-colors:border-solid";
  if (share > 0.75) {
    return `ak:bg-chart-level-4 ${edge}`;
  }
  if (share > 0.5) {
    return `ak:bg-chart-level-3 ${edge}`;
  }
  if (share > 0.25) {
    return `ak:bg-chart-level-2 ${edge}`;
  }
  return `ak:bg-chart-level-1 ${edge}`;
}

/** A cell that held nothing: a step of the surface, sunk into it, its edge kept in forced colors. */
export const quietFill =
  "ak:bg-surface-3 ak:shadow-ui-well ak:forced-colors:border ak:forced-colors:border-dashed";

/** A cell's fill: busy by its share of the busiest, or quiet with nothing. */
export function cellFill(value: number, busiest: number): string {
  return value > 0 && busiest > 0 ? busyFill(value / busiest) : quietFill;
}
