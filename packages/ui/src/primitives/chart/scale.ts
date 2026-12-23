/**
 * What every chart computes, the one place that reads d3: where a value or a category falls on an
 * axis, which values an axis names, and the path of a line or an area. Charts draw their own SVG
 * from tokens with what this returns.
 *
 * Decision: d3-scale and d3-shape compute and never draw, and nothing past this file imports them
 * nor takes a type of theirs, so replacing them is rewriting this file.
 */
import { scaleBand, scaleLinear } from "d3-scale";
import { arc, area, line, pie } from "d3-shape";

/**
 * One to four of something a chart tells apart by its series' colors, such as its series.
 *
 * Decision: four at most, since each takes one of the theme's four chart colors, and a fifth would
 * share one with another and could not be told from it; a chart that cannot be read is worse than
 * one that is not written.
 */
export type UpToFour<T> =
  | readonly [T]
  | readonly [T, T]
  | readonly [T, T, T]
  | readonly [T, T, T, T];

/**
 * A series of a chart: its `key`, its `label` as the person reads it, and its value per category.
 */
export type ChartSeries = {
  key: string;
  label: string;
  values: readonly number[];
};

/** A value axis: where a value falls along `length`, and the values its guides name. */
export type ValueAxis = { at: (value: number) => number; ticks: readonly number[] };

/**
 * The axis of `values` along `length`, from zero, or from the lowest value when one is below it,
 * to a round value past the highest, named at about `count` even steps, so its guides fall on
 * round values, and only at whole ones when its values are `whole`. Values that are all zero name
 * zero alone, as nothing happened. Drawn upward when `upward`, as a vertical axis is.
 */
export function valueAxis(
  values: readonly number[],
  length: number,
  {
    count = 4,
    upward = true,
    whole = false,
  }: { count?: number; upward?: boolean; whole?: boolean } = {},
): ValueAxis {
  const low = Math.min(0, ...values);
  const high = Math.max(...values, 0);
  const scale = scaleLinear()
    .domain([low, high === low ? low + 1 : high])
    .nice(count)
    .range(upward ? [length, 0] : [0, length]);
  if (high === low) return { at: (value) => scale(value), ticks: [low] };
  // A round step below one divides one, so the whole values among its ticks are a step of one.
  const ticks = scale.ticks(count).filter((tick) => !whole || Number.isInteger(tick));
  return { at: (value) => scale(value), ticks };
}

/** Where each of `count` categories falls along `length`, from end to end, as a line's points. */
export function pointAt(count: number, length: number): (index: number) => number {
  return (index) => (count < 2 ? length / 2 : (index / (count - 1)) * length);
}

/**
 * The band of each of `count` categories along `length`, as bars take it: where it starts and its
 * width, with `gap`, a share of a band, kept empty between two of them.
 */
export function bandAt(
  count: number,
  length: number,
  gap: number,
): { start: (index: number) => number; width: number } {
  const scale = scaleBand<number>()
    .domain(Array.from({ length: count }, (_, index) => index))
    .range([0, length])
    .paddingInner(gap)
    .paddingOuter(gap / 2);
  return { start: (index) => scale(index) ?? 0, width: scale.bandwidth() };
}

/** The path of a line through `points`, each an x and a y. */
export function linePath(points: readonly (readonly [number, number])[]): string {
  return line()(points.map(([x, y]) => [x, y])) ?? "";
}

/** The path of the area between a line through `points` and the height `base`. */
export function areaPath(points: readonly (readonly [number, number])[], base: number): string {
  return area().y0(base)(points.map(([x, y]) => [x, y])) ?? "";
}

/**
 * The categories an axis names, at most `room` of them, as many as fit its width: every one when
 * they fit, and otherwise up to five spread from the first to the last, with `mark` in place of the
 * inner one nearest it, so the one that matters is named.
 */
export function namedCategories(
  count: number,
  mark: number | undefined,
  room = 7,
): readonly number[] {
  if (count <= room) return Array.from({ length: count }, (_, index) => index);
  const steps = Math.max(1, Math.min(5, room) - 1);
  const named = Array.from({ length: steps + 1 }, (_, step) =>
    Math.round(((count - 1) * step) / steps),
  );
  if (mark !== undefined && !named.includes(mark)) {
    // The first and the last stay, so the axis always says where it starts and ends.
    const inner = named.slice(1, -1);
    if (inner.length === 0) return named;
    const nearest = inner.reduce((best, index) =>
      Math.abs(index - mark) < Math.abs(best - mark) ? index : best,
    );
    named[named.indexOf(nearest)] = mark;
  }
  return named.toSorted((a, b) => a - b);
}

/**
 * The path of each of `values` as a part of a ring around the origin, from `inner` to `outer`
 * radius, clockwise from the top in their order, `gap` pixels apart at the outer edge; a part of
 * zero or below draws none and its path is empty. With `inner` zero, the parts of a pie.
 */
export function ringParts(
  values: readonly number[],
  outer: number,
  inner: number,
  gap: number,
): readonly string[] {
  const shares = pie<number>()
    .sort(null)
    .value((value) => Math.max(0, value))
    .padAngle(values.filter((value) => value > 0).length > 1 && outer > 0 ? gap / outer : 0)([
    ...values,
  ]);
  const draw = arc<{ startAngle: number; endAngle: number; padAngle: number }>()
    .innerRadius(inner)
    .outerRadius(outer);
  return shares.map((part, index) => ((values[index] ?? 0) > 0 ? (draw(part) ?? "") : ""));
}

/**
 * The path of a share of a ring around the origin, from `inner` to `outer` radius, clockwise from
 * the top: a share of one or past it draws the ring whole, and none, nothing.
 */
export function ringShare(share: number, outer: number, inner: number): string {
  const whole = Math.PI * 2;
  return (
    arc()({
      innerRadius: inner,
      outerRadius: outer,
      startAngle: 0,
      endAngle: Math.max(0, Math.min(1, share)) * whole,
    }) ?? ""
  );
}

/**
 * Where the point at `radius` on the spoke `index` of `count` falls around the origin, the first
 * spoke upward and the others clockwise, as a radar's axes go.
 */
export function spokeAt(index: number, count: number, radius: number): readonly [number, number] {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}
