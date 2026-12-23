import type { ReactElement } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import {
  CHART,
  areaPath,
  bandAt,
  linePath,
  pointAt,
  restFill,
  seriesFill,
  valueAxis,
} from "../../primitives/chart/index.ts";
import type { ValueAxis } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { miniChart } from "./mini-chart.variants.ts";

/** How a mini chart draws its values: a `line`, a `bar` per value, or an `area`. */
export type MiniShape = "line" | "bar" | "area";

export type RootProps = Omit<PartProps<"span">, "children"> & {
  /** What the values are, which a screen reader says before the marked one. */
  label: string;
  /** The values in order, the oldest first. */
  values: readonly number[];
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /** The index of the value that matters, which a screen reader says; the last by default. */
  mark?: number | undefined;
  /**
   * `line` draws a line through the values, `bar` a bar per value, the marked one in the first
   * color and the others in the dim line, and `area` a line over a light fill down to its base.
   * @default 'line'
   */
  shape?: MiniShape | undefined;
};

// The box a mini chart draws in, which its size stretches: its marks are bars, paths and lines
// whose stroke keeps its width, so nothing in it bends.
const WIDE = 100;
const HIGH = 24;

function Bars({ values, marked, y }: { values: readonly number[]; marked: number; y: ValueAxis }) {
  const band = bandAt(values.length, WIDE, CHART.miniBandGap);
  return values.map((value, index) => (
    <rect
      key={index}
      x={band.start(index)}
      y={Math.min(y.at(value), y.at(0))}
      width={band.width}
      height={Math.abs(y.at(0) - y.at(value))}
      className={index === marked ? seriesFill[0] : restFill}
    />
  ));
}

function Line({ values, y, area }: { values: readonly number[]; y: ValueAxis; area: boolean }) {
  const slots = miniChart();
  const x = pointAt(values.length, WIDE);
  const points = values.map((value, index) => [x(index), y.at(value)] as const);
  return (
    <>
      {area ? <path d={areaPath(points, y.at(0))} className={slots.area()} /> : null}
      <path d={linePath(points)} className={slots.line()} />
    </>
  );
}

/**
 * How a value went lately, small enough to sit in a row beside its figure, such as the runs of the
 * last week: a line, bars or an area in the chart's colors, with no axis. A screen reader says its
 * label and the marked value, as "Runs: 18", and nothing of the drawing.
 */
export function Root({
  label,
  values,
  unit,
  mark,
  shape = "line",
  ...rest
}: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = miniChart();
  const marked = mark ?? values.length - 1;
  const said = values[marked];
  const y = valueAxis(values, HIGH);
  return usePart("span", slots.root(), rest, {
    children: (
      <>
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${WIDE} ${HIGH}`}
          preserveAspectRatio="none"
          className={slots.drawing()}
        >
          {shape === "bar" ? (
            <Bars values={values} marked={marked} y={y} />
          ) : (
            <Line values={values} y={y} area={shape === "area"} />
          )}
        </svg>
        <Hidden>
          {said === undefined
            ? label
            : `${label}: ${quantityText({ value: said, unit }, language)}`}
        </Hidden>
      </>
    ),
  });
}
