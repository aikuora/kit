import type { ReactElement } from "react";

import {
  CategoryChart,
  Marker,
  areaPath,
  linePath,
  lineStroke,
  seriesArea,
  seriesStroke,
  step,
} from "../../primitives/chart/index.ts";
import type { CategoryChartProps, Plot } from "../../primitives/chart/index.ts";

/** How a line chart draws each series: a `line`, or an `area`, a line over a light fill. */
export type LineShape = "line" | "area";

export type RootProps = CategoryChartProps & {
  /**
   * `line` draws each series as a line; `area` lays a light fill of its color under each line,
   * down to the base line, for a value that adds up, such as tokens per day.
   * @default 'line'
   */
  shape?: LineShape | undefined;
};

function pointsOf(values: readonly number[], plot: Plot): (readonly [number, number])[] {
  return values.map((value, index) => [plot.x(index), plot.y.at(value)] as const);
}

function Lines({
  plot,
  series,
  shape,
}: Pick<RootProps, "series"> & { plot: Plot; shape: LineShape }) {
  return series.map((each, index) => {
    const points = pointsOf(each.values, plot);
    return (
      <g key={each.key}>
        {shape === "area" ? (
          <path d={areaPath(points, plot.y.at(0))} className={seriesArea[step(index)]} />
        ) : null}
        <path d={linePath(points)} className={`${lineStroke} ${seriesStroke[step(index)]}`} />
      </g>
    );
  });
}

/**
 * How a value moves across categories, such as runs per day: each series a line in its color, the
 * first in the accent, over a value axis named at round values with a dotted guide at each and the
 * categories under it, end to end; the marked category a dot on the first line in a ring. As an
 * `area`, each line lays a light fill under it. With more than one series a legend goes under it.
 * It is a figure named by its label, and a screen reader reads its values as a table.
 */
export function Root({ shape = "line", ...props }: RootProps): ReactElement {
  const { series, categories, mark } = props;
  return (
    <CategoryChart {...props} layout="points" range={series.flatMap((each) => each.values)}>
      {(plot) => (
        <>
          <Lines plot={plot} series={series} shape={shape} />
          {mark === undefined || mark < 0 || mark >= categories.length ? null : (
            <Marker x={plot.x(mark)} y={plot.y.at(series[0].values[mark] ?? 0)} />
          )}
        </>
      )}
    </CategoryChart>
  );
}
