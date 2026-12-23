import type { ReactElement } from "react";

import {
  CHART,
  Drawing,
  ShareLegend,
  figureLook,
  ringParts,
  seriesFill,
  step,
} from "../../primitives/chart/index.ts";
import type { ChartPart, UpToFour } from "../../primitives/chart/index.ts";
import { cn } from "../../utils/cn.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { pieChart } from "./pie-chart.variants.ts";

/** A whole drawn round: as a `pie`, its parts to the middle, or as a `donut`, a ring. */
export type PieShape = "pie" | "donut";

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What the whole is, which names the figure. */
  label: string;
  /** One to four parts of the whole, in order, each with its `key`, `label` and value. */
  segments: UpToFour<ChartPart>;
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /**
   * `pie` draws the parts to the middle; `donut`, a ring.
   * @default 'pie'
   */
  shape?: PieShape | undefined;
};

// A slice per value, in its color, each a little apart from the next; none for a value of nothing.
function Slices({ values, radius, hole }: { values: number[]; radius: number; hole: number }) {
  return ringParts(values, radius, hole, CHART.segmentGap).map((d, index) =>
    d === "" ? null : <path key={index} d={d} className={seriesFill[step(index)]} />,
  );
}

/**
 * How a whole splits into parts, drawn round, such as the languages of a repository: a circle split
 * by each part's share of the whole, clockwise from the top, each part in its color, a little apart;
 * as a donut, a ring. Under it the legend of each label and its share, which a screen reader reads,
 * each part with its share and its value. A part below zero draws nothing and counts as none of
 * the whole.
 */
export function Root({ label, segments, unit, shape = "pie", ...rest }: RootProps): ReactElement {
  const slots = pieChart();
  return usePart("figure", cn(figureLook, slots.root()), rest, {
    "aria-label": label,
    children: (
      <>
        <Drawing holder={slots.holder()} drawing={slots.drawing()} centered>
          {({ radius }) => (
            <Slices
              values={segments.map((segment) => segment.value)}
              radius={radius}
              hole={shape === "donut" ? Math.max(0, radius - CHART.ring) : 0}
            />
          )}
        </Drawing>
        <ShareLegend parts={segments} unit={unit} />
      </>
    ),
  });
}
