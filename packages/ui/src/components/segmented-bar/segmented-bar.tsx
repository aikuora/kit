import type { ReactElement } from "react";

import {
  CHART,
  Drawing,
  ShareLegend,
  figureLook,
  seriesFill,
  shareOf,
  step,
} from "../../primitives/chart/index.ts";
import type { ChartPart, UpToFour } from "../../primitives/chart/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { segmentedBar } from "./segmented-bar.variants.ts";

/** The radius of a part's corners, in pixels. */
const CORNER = 2;

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What the whole is, which names the figure. */
  label: string;
  /** One to four parts of the whole, in order, each with its `key`, `label` and value. */
  segments: UpToFour<ChartPart>;
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
};

function Parts({
  segments,
  width,
  height,
}: {
  segments: readonly ChartPart[];
  width: number;
  height: number;
}) {
  const share = shareOf(segments);
  const room = Math.max(0, width - CHART.segmentGap * (segments.length - 1));
  let reached = 0;
  return segments.map((segment, index) => {
    const x = reached;
    const length = share(segment.value) * room;
    reached += length + CHART.segmentGap;
    return length === 0 ? null : (
      <rect
        key={segment.key}
        x={x}
        y={0}
        width={length}
        height={height}
        rx={CORNER}
        className={seriesFill[step(index)]}
      />
    );
  });
}

/**
 * How a whole splits into parts, such as the languages of a repository: one bar split by each
 * part's share of the whole, a little apart, each part in its color, with a legend under it of each
 * label and its share. It is a figure named by its label, whose legend a screen reader reads, each
 * part with its share and its value. A part below zero draws nothing and counts as none of the
 * whole.
 */
export function Root({ label, segments, unit, ...rest }: RootProps): ReactElement {
  const slots = segmentedBar();
  return usePart("figure", figureLook, rest, {
    "aria-label": label,
    children: (
      <>
        <Drawing holder={slots.holder()} drawing={slots.drawing()}>
          {({ width, height }) => <Parts segments={segments} width={width} height={height} />}
        </Drawing>
        <ShareLegend parts={segments} unit={unit} />
      </>
    ),
  });
}
