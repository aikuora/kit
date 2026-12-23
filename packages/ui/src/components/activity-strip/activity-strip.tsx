import type { ReactElement } from "react";

import { cellFill } from "../../primitives/chart/index.ts";
import { Hidden } from "../../primitives/hidden/index.ts";
import { cn } from "../../utils/cn.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { activityStrip } from "./activity-strip.variants.ts";

/** A day of an activity strip: how the person reads it, such as `Nov 14: 2 h`, and its value. */
export interface ActivityDay {
  label: string;
  value: number;
}

export type RootProps = Omit<PartProps<"ol">, "children"> & {
  /** What the strip shows, which names its list. */
  label: string;
  /** The days in order, the oldest first. */
  days: readonly ActivityDay[];
  /** The index of the day that matters, such as today, said as the current date. */
  mark?: number | undefined;
};

/**
 * How busy something was day by day, such as a work session over the last two weeks: a list named
 * by its label with a cell per day, side by side at equal widths. A day with nothing is sunk into
 * the surface, and any other is one of the chart's four levels of one hue by its share of the
 * busiest, so the busy days read at a glance; the marked day has the marker's dot under it. A
 * screen reader reads each day as it was written.
 */
export function Root({ label, days, mark, ...rest }: RootProps): ReactElement {
  const slots = activityStrip();
  const busiest = Math.max(0, ...days.map((day) => day.value));
  return usePart("ol", slots.root(), rest, {
    "aria-label": label,
    children: days.map((day, index) => (
      <li key={index} aria-current={index === mark ? "date" : undefined} className={slots.day()}>
        <span
          aria-hidden="true"
          data-cell=""
          className={cn(slots.cell(), cellFill(day.value, busiest))}
        />
        <span aria-hidden="true" className={activityStrip({ marked: index === mark }).dot()} />
        <Hidden>{day.label}</Hidden>
      </li>
    )),
  });
}
