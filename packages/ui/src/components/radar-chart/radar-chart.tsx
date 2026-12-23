import { useRef } from "react";
import type { ReactElement } from "react";

import {
  ChartFigure,
  DEFAULT_DENSITY,
  axisText,
  seriesArea,
  seriesStroke,
  spokeAt,
  step,
  useChartBox,
  valueAxis,
} from "../../primitives/chart/index.ts";
import type { ChartDensity, ChartSeries, UpToFour } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { radarChart } from "./radar-chart.variants.ts";

/**
 * The axes of a radar, three to eight, as the person reads them.
 *
 * Decision: three at least, since two spokes draw a line and no shape; eight at most, since past
 * eight the names around the chart no longer fit beside one another at its size.
 */
export type RadarAxes =
  | readonly [string, string, string]
  | readonly [string, string, string, string]
  | readonly [string, string, string, string, string]
  | readonly [string, string, string, string, string, string]
  | readonly [string, string, string, string, string, string, string]
  | readonly [string, string, string, string, string, string, string, string];

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What is compared, which names the figure. */
  label: string;
  /** Three to eight axes, the first upward and the others clockwise. */
  axes: RadarAxes;
  /** One to four series, each with a value per axis. */
  series: UpToFour<ChartSeries>;
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /**
   * `comfortable` draws the chart 320 px tall, for a page with room; `compact` draws it 256 px tall,
   * for a small place such as a card.
   * @default 'comfortable'
   */
  density?: ChartDensity | undefined;
};

// The names around the spokes take two lines' room above and below, and beside, about the longest
// name's width in the code font, whose letters are six tenths of its size wide.
function radiusOf(axes: RadarAxes, box: { width: number; height: number; font: number }) {
  const longest = Math.max(...axes.map((name) => name.length));
  return Math.max(
    0,
    Math.min(box.height / 2 - box.font * 2, box.width / 2 - box.font * (longest * 0.6 + 1)),
  );
}

function Spokes({ axes, radius, font }: { axes: RadarAxes; radius: number; font: number }) {
  const slots = radarChart();
  return axes.map((name, index) => {
    const [x, y] = spokeAt(index, axes.length, radius);
    const [nx, ny] = spokeAt(index, axes.length, radius + font);
    const anchor = Math.abs(nx) < font ? "middle" : nx > 0 ? "start" : "end";
    return (
      <g key={index}>
        <line x1={0} y1={0} x2={x} y2={y} className={slots.spoke()} />
        <text x={nx} y={ny} dy="0.35em" textAnchor={anchor} className={axisText}>
          {name}
        </text>
      </g>
    );
  });
}

/**
 * How several things compare on the same axes, such as the use of each kind of extension: a spoke
 * per axis from the middle, the first upward and the others clockwise, each named at its end in
 * the code font, small and muted; the round values of the axis as dotted polygons; and each series
 * a polygon of its values, its line in its color and its inside a light fill of it, so the series
 * behind still show; as tall as its `density`. With more than one series a legend goes under it.
 * It is a figure named by its label, and a screen reader reads its values as a table, a row per
 * series and a column per axis. A value below zero falls at the middle, and the table still says
 * it.
 */
export function Root({
  axes,
  series,
  unit,
  density = DEFAULT_DENSITY,
  ...rest
}: RootProps): ReactElement {
  const { language } = useLocale();
  const holder = useRef<HTMLDivElement>(null);
  const box = useChartBox(holder);
  const slots = radarChart({ density });
  const radius = radiusOf(axes, box);
  const values = series.flatMap((each) => each.values.map((value) => Math.max(0, value)));
  const axis = valueAxis(values, radius, { count: 3, upward: false });
  const polygon = (radii: readonly number[]) =>
    radii.map((r, index) => spokeAt(index, axes.length, r).join(",")).join(" ");
  return (
    <ChartFigure
      {...rest}
      columns={axes}
      rows={series.map((each) => ({
        label: each.label,
        cells: axes.map((_, index) =>
          quantityText({ value: each.values[index] ?? 0, unit }, language),
        ),
      }))}
      legend={series.map((each) => each.label)}
    >
      <div ref={holder} className={slots.holder()}>
        <svg width={box.width} height={box.height} className={slots.drawing()}>
          <g transform={`translate(${box.width / 2} ${box.height / 2})`}>
            {axis.ticks
              .filter((tick) => tick > 0)
              .map((tick) => (
                <polygon
                  key={tick}
                  points={polygon(axes.map(() => axis.at(tick)))}
                  className={slots.guide()}
                />
              ))}
            <Spokes axes={axes} radius={radius} font={box.font} />
            {series.map((each, index) => (
              <polygon
                key={each.key}
                points={polygon(axes.map((_, at) => axis.at(Math.max(0, each.values[at] ?? 0))))}
                className={`${seriesArea[step(index)]} ${seriesStroke[step(index)]} ${slots.shape()}`}
              />
            ))}
          </g>
        </svg>
      </div>
    </ChartFigure>
  );
}
