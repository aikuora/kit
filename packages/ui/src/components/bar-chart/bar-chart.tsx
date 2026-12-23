import type { ReactElement } from "react";

import { CategoryChart, step } from "../../primitives/chart/index.ts";
import type { CategoryChartProps, Plot } from "../../primitives/chart/index.ts";
import { bar } from "./bar-chart.variants.ts";

/** The radius of a bar's corners, in pixels. */
const CORNER = 2;

export type RootProps = CategoryChartProps & {
  /**
   * A value the value axis reaches at least, so charts side by side with the same `max` share their
   * scale; unset, the axis reaches a round value past the highest bar.
   */
  max?: number | undefined;
};

/** The color of the part of `place` in the bar of `index`. */
function placeOf(place: number, index: number, single: boolean, mark: number | undefined) {
  if (single && mark !== undefined) {
    return index === mark ? 0 : "rest";
  }
  return step(place);
}

function Bars({
  plot,
  series,
  categories,
  mark,
}: Pick<RootProps, "series" | "categories" | "mark"> & { plot: Plot }) {
  return categories.map((_, index) => {
    let reached = 0;
    return (
      <g key={index}>
        {series.map((each, place) => {
          const value = Math.max(0, each.values[index] ?? 0);
          const bottom = plot.y.at(reached);
          reached += value;
          const top = plot.y.at(reached);
          // The parts of a stack stand apart, so each reads as its own.
          const height = Math.max(0, bottom - top - (place === 0 ? 0 : plot.stackGap));
          return value === 0 ? null : (
            <rect
              key={each.key}
              data-bar=""
              x={plot.band.start(index)}
              y={top}
              width={plot.band.width}
              height={height}
              rx={CORNER}
              className={bar({ place: placeOf(place, index, series.length === 1, mark) })}
            />
          );
        })}
      </g>
    );
  });
}

/**
 * How much there is in each category, such as the actions of each day: a bar per category over a
 * value axis named at round values, with a dotted guide at each and the categories under it, the
 * bars wider than the room between them. Each series is a part of the bar, stacked from the base
 * line in its order and color, with a legend under the chart when there is more than one. With one
 * series the marked bar is the first color and the others the dim line, as today stands out among
 * the days. It is a figure named by its label, and a screen reader reads its values as a table. A
 * value below zero draws no bar, and the table still says it.
 */
export function Root({ max, ...props }: RootProps): ReactElement {
  const { series, categories } = props;
  const totals = categories.map((_, index) =>
    series.reduce((sum, each) => sum + Math.max(0, each.values[index] ?? 0), 0),
  );
  return (
    <CategoryChart {...props} layout="bands" range={max === undefined ? totals : [...totals, max]}>
      {(plot) => <Bars plot={plot} series={series} categories={categories} mark={props.mark} />}
    </CategoryChart>
  );
}
