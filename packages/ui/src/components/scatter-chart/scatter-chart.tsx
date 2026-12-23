import { useRef } from "react";
import type { ReactElement } from "react";

import {
  CHART,
  ChartFigure,
  DEFAULT_DENSITY,
  DENSITY,
  Marker,
  axisText,
  baseLine,
  guideLine,
  useChartBox,
  valueAxis,
} from "../../primitives/chart/index.ts";
import type { ChartBox, ChartDensity, ValueAxis } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import type { PartProps } from "../../utils/part.ts";
import { axisQuantityText, isWhole, quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { cn } from "../../utils/cn.ts";
import { scatterChart } from "./scatter-chart.variants.ts";

/** An axis of values: what it measures, as the person reads it, and the unit of its values. */
export interface ScatterAxis {
  label: string;
  unit: QuantityUnit;
}

/** A point of a scatter: its `key`, its `label` as the person reads it, and its two values. */
export interface ScatterPoint {
  key: string;
  label: string;
  x: number;
  y: number;
}

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What is compared, which names the figure. */
  label: string;
  /** The points, each with its two values. */
  points: readonly ScatterPoint[];
  /** What the horizontal axis measures, and its unit. */
  x: ScatterAxis;
  /** What the vertical axis measures, and its unit. */
  y: ScatterAxis;
  /** The key of the point that matters, drawn as the marker. */
  mark?: string | undefined;
  /**
   * `comfortable` draws the chart 224 px tall, its vertical axis named at about three steps, for a
   * page with room; `compact` draws it 128 px tall, at about four, for a small place such as a card.
   * @default 'comfortable'
   */
  density?: ChartDensity | undefined;
};

// The axes' values are drawn in the code font, whose every character is six tenths of its size wide.
const CHARACTER = 0.6;

interface Layout {
  left: number;
  top: number;
  width: number;
  height: number;
  across: ValueAxis;
  up: ValueAxis;
}

function layoutOf(
  points: readonly ScatterPoint[],
  axes: Pick<RootProps, "x" | "y">,
  box: ChartBox,
  frame: { language: string; ticks: number },
): Layout {
  const { width, height, font } = box;
  const { language, ticks } = frame;
  const ys = points.map((point) => point.y);
  const xs = points.map((point) => point.x);
  const probe = valueAxis(ys, height, { whole: isWhole(axes.y.unit), count: ticks });
  const sayProbe = axisQuantityText(probe.ticks, axes.y.unit, language);
  const left =
    Math.ceil(Math.max(...probe.ticks.map((tick) => sayProbe(tick).length)) * font * CHARACTER) +
    font;
  const top = font * 2;
  const plotWidth = Math.max(0, width - left - font);
  const plotHeight = Math.max(0, height - top - font * 2.25);
  // As many values across as fit side by side, each as wide as the widest with a space after it.
  const first = valueAxis(xs, plotWidth, { upward: false, whole: isWhole(axes.x.unit) }).ticks;
  const sayFirst = axisQuantityText(first, axes.x.unit, language);
  const widest = Math.max(...first.map((tick) => sayFirst(tick).length));
  const across = valueAxis(xs, plotWidth, {
    upward: false,
    whole: isWhole(axes.x.unit),
    count: Math.max(2, Math.floor(plotWidth / ((widest * CHARACTER + 2) * font))),
  });
  const up = valueAxis(ys, plotHeight, { whole: isWhole(axes.y.unit), count: ticks });
  return { left, top, width: plotWidth, height: plotHeight, across, up };
}

function Axes({
  at,
  axes,
  font,
  language,
}: {
  at: Layout;
  axes: Pick<RootProps, "x" | "y">;
  font: number;
  language: string;
}) {
  const sayUp = axisQuantityText(at.up.ticks, axes.y.unit, language);
  const sayAcross = axisQuantityText(at.across.ticks, axes.x.unit, language);
  return (
    <>
      <text x={0} y={font} className={axisText}>
        {axes.y.label}
      </text>
      {at.up.ticks.map((tick) => {
        const y = at.top + at.up.at(tick);
        return (
          <g key={tick}>
            <line
              x1={at.left}
              x2={at.left + at.width}
              y1={y}
              y2={y}
              className={tick === 0 ? baseLine : guideLine}
            />
            <text x={at.left - font / 2} y={y} dy="0.35em" textAnchor="end" className={axisText}>
              {sayUp(tick)}
            </text>
          </g>
        );
      })}
      {at.across.ticks.map((tick) => (
        <text
          key={tick}
          x={at.left + at.across.at(tick)}
          y={at.top + at.height + font * 1.75}
          textAnchor="middle"
          className={axisText}
        >
          {sayAcross(tick)}
        </text>
      ))}
      <text x={at.left + at.width} y={font} textAnchor="end" className={axisText}>
        {axes.x.label}
      </text>
    </>
  );
}

/**
 * How two values of the same things go together, such as the size and the load time of each
 * framework: each point a dot over two value axes, named at round values with dotted guides, what
 * each axis measures written over the plot, the vertical one at its start and the horizontal one at
 * its end, where no point covers it; the marked point the marker, the others the dim line; as tall
 * as its `density`. It is a figure named by its label, and a screen reader reads each point's two
 * values as a table.
 */
export function Root({
  points,
  x,
  y,
  mark,
  density = DEFAULT_DENSITY,
  ...rest
}: RootProps): ReactElement {
  const { language } = useLocale();
  const holder = useRef<HTMLDivElement>(null);
  const box = useChartBox(holder);
  const slots = scatterChart();
  const { height, ticks } = DENSITY[density];
  const at = layoutOf(points, { x, y }, box, { language, ticks });
  return (
    <ChartFigure
      {...rest}
      columns={[x.label, y.label]}
      rows={points.map((point) => ({
        label: point.label,
        marked: point.key === mark,
        cells: [
          quantityText({ value: point.x, unit: x.unit }, language),
          quantityText({ value: point.y, unit: y.unit }, language),
        ],
      }))}
    >
      <div ref={holder} className={cn(slots.holder(), height)}>
        <svg width={box.width} height={box.height} className={slots.drawing()}>
          <Axes at={at} axes={{ x, y }} font={box.font} language={language} />
          <g transform={`translate(${at.left} ${at.top})`}>
            {points.map((point) =>
              point.key === mark ? null : (
                <circle
                  key={point.key}
                  cx={at.across.at(point.x)}
                  cy={at.up.at(point.y)}
                  r={CHART.point}
                  className={slots.point()}
                />
              ),
            )}
            {points
              .filter((point) => point.key === mark)
              .map((point) => (
                <Marker key={point.key} x={at.across.at(point.x)} y={at.up.at(point.y)} />
              ))}
          </g>
        </svg>
      </div>
    </ChartFigure>
  );
}
