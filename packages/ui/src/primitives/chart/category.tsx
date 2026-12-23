import { useRef } from "react";
import type { ReactElement, ReactNode } from "react";

import { useLocale } from "../../locale/index.ts";
import { axisQuantityText, isWhole, quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import type { PartProps } from "../../utils/part.ts";
import { CHART, useChartBox } from "./box.ts";
import { DEFAULT_DENSITY, DENSITY } from "./density.ts";
import type { ChartDensity } from "./density.ts";
import { ChartFigure } from "./figure.tsx";
import { axisText, baseLine, guideLine, markedText } from "./marks.tsx";
import { bandAt, namedCategories, pointAt, valueAxis } from "./scale.ts";
import type { ChartSeries, UpToFour, ValueAxis } from "./scale.ts";

/** Where a chart lays its marks: the plot's box inside the chart, and its two axes. */
export interface Plot {
  width: number;
  height: number;
  y: ValueAxis;
  /** The middle of the category at `index`. */
  x: (index: number) => number;
  band: { start: (index: number) => number; width: number };
  /** The room between the parts of a stack. */
  stackGap: number;
}

/**
 * What every chart over categories takes: its `label`, its `categories` as the person reads them,
 * one to four `series`, the `unit` its values are in, and `mark`, the category that matters, such
 * as today.
 */
export type CategoryChartProps = Omit<PartProps<"figure">, "children"> & {
  /** The chart's name, which a screen reader says before its values. */
  label: string;
  /** What each category is, as the person reads it, such as "Dec 18", in order. */
  categories: readonly string[];
  /** One to four series, each with a value per category. */
  series: UpToFour<ChartSeries>;
  /** What its values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /** The index of the category that matters, such as today, named in the ink and said as current. */
  mark?: number | undefined;
  /**
   * `comfortable` draws the chart 224 px tall, its value axis named at about three steps, for a
   * page with room; `compact` draws it 128 px tall, at about four, for a small place such as a card.
   * @default 'comfortable'
   */
  density?: ChartDensity | undefined;
};

// The axis's values are drawn in the code font, whose every character is six tenths of its size
// wide, so the room they take is known before they are drawn.
const CHARACTER = 0.6;

interface Layout {
  left: number;
  top: number;
  plot: Plot;
  named: readonly number[];
  say: (value: number) => string;
}

function layoutOf(
  props: Pick<CategoryChartProps, "categories" | "unit"> & { marked: number | undefined },
  box: { width: number; height: number; font: number },
  frame: { layout: "points" | "bands"; range: readonly number[]; language: string; ticks: number },
): Layout {
  const { width, height, font } = box;
  const whole = isWhole(props.unit);
  const count = frame.ticks;
  const probe = valueAxis(frame.range, height, { whole, count });
  const sayProbe = axisQuantityText(probe.ticks, props.unit, frame.language);
  const widest = Math.max(...probe.ticks.map((tick) => sayProbe(tick).length));
  const left = Math.ceil(widest * font * CHARACTER) + font;
  const top = font / 2;
  const right = frame.layout === "points" ? font / 2 : 0;
  const plotWidth = Math.max(0, width - left - right);
  const plotHeight = Math.max(0, height - top - font * 2.25);
  const y = valueAxis(frame.range, plotHeight, { whole, count });
  const point = pointAt(props.categories.length, plotWidth);
  const band = bandAt(props.categories.length, plotWidth, CHART.bandGap);
  const x = (index: number) =>
    frame.layout === "points" ? point(index) : band.start(index) + band.width / 2;
  // As many categories as fit side by side, each as wide as the longest with a space after it.
  const longest = Math.max(0, ...props.categories.map((category) => category.length));
  const room = Math.max(2, Math.floor(plotWidth / ((longest * CHARACTER + 1.5) * font)));
  return {
    left,
    top,
    plot: { width: plotWidth, height: plotHeight, y, x, band, stackGap: CHART.stackGap },
    named: namedCategories(props.categories.length, props.marked, room),
    say: axisQuantityText(y.ticks, props.unit, frame.language),
  };
}

/** The guides of the value axis, a dotted one at each round value and the solid base at zero. */
function Guides({ at, font }: { at: Layout; font: number }) {
  return at.plot.y.ticks.map((tick) => {
    const y = at.top + at.plot.y.at(tick);
    return (
      <g key={tick}>
        <line
          x1={at.left}
          x2={at.left + at.plot.width}
          y1={y}
          y2={y}
          className={tick === 0 ? baseLine : guideLine}
        />
        <text x={at.left - font / 2} y={y} dy="0.35em" textAnchor="end" className={axisText}>
          {at.say(tick)}
        </text>
      </g>
    );
  });
}

/** The names of the categories under the plot, the marked one in the ink. */
function Names(props: {
  at: Layout;
  font: number;
  categories: readonly string[];
  marked: number | undefined;
  points: boolean;
}) {
  const { at, font, categories, marked, points } = props;
  const anchor = (place: number) => {
    if (points && place === 0) {
      return "start";
    }
    return points && place === at.named.length - 1 ? "end" : "middle";
  };
  return at.named.map((index, place) => (
    <text
      key={index}
      x={at.left + at.plot.x(index)}
      y={at.top + at.plot.height + font * 1.75}
      textAnchor={anchor(place)}
      className={index === marked ? markedText : axisText}
    >
      {categories[index]}
    </text>
  ));
}

/**
 * A chart over categories: its value axis on the left, named at round values, whole ones for a
 * unit never split, with a dotted guide each and a solid base line, its categories under it, the
 * one marked in the ink, and what `children` draws on the plot, which takes the categories as
 * `points`, end to end, or as `bands`. `range` holds every value the axis must reach, such as the
 * totals of stacked bars. Its `density` sets the plot's height and how many steps name the axis.
 */
export function CategoryChart({
  categories,
  series,
  unit,
  mark,
  density = DEFAULT_DENSITY,
  layout,
  range,
  children,
  ...rest
}: CategoryChartProps & {
  layout: "points" | "bands";
  range: readonly number[];
  children: (plot: Plot) => ReactNode;
}): ReactElement {
  const { language } = useLocale();
  const holder = useRef<HTMLDivElement>(null);
  const box = useChartBox(holder);
  // A mark past the categories names none of them.
  const marked = mark !== undefined && mark >= 0 && mark < categories.length ? mark : undefined;
  const { height, ticks } = DENSITY[density];
  const at = layoutOf({ categories, unit, marked }, box, { layout, range, language, ticks });
  return (
    <ChartFigure
      {...rest}
      columns={categories}
      rows={series.map((each) => ({
        label: each.label,
        cells: each.values.map((value) => quantityText({ value, unit }, language)),
      }))}
      legend={series.map((each) => each.label)}
      marked={marked}
    >
      <div
        ref={holder}
        className={`ak:relative ${height} ak:w-full ak:min-w-0 ak:font-code ak:text-meta`}
      >
        <svg
          width={box.width}
          height={box.height}
          className="ak:absolute ak:inset-0 ak:block ak:overflow-visible"
        >
          <Guides at={at} font={box.font} />
          <Names
            at={at}
            font={box.font}
            categories={categories}
            marked={marked}
            points={layout === "points"}
          />
          <g transform={`translate(${at.left} ${at.top})`}>{children(at.plot)}</g>
        </svg>
      </div>
    </ChartFigure>
  );
}
