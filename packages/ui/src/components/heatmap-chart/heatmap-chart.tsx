import { Fragment } from "react";
import type { ReactElement } from "react";

import { ChartFigure, cellFill } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import { cn } from "../../utils/cn.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { heatmapChart } from "./heatmap-chart.variants.ts";

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What is counted where two things meet, which names the figure. */
  label: string;
  /** The rows as the person reads them, such as the weekdays. */
  rows: readonly string[];
  /** The columns as the person reads them, such as the hours. */
  columns: readonly string[];
  /** A row of a value per column for each row. */
  values: readonly (readonly number[])[];
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /** The index of the column that matters, such as the hour of now, named in the ink. */
  mark?: number | undefined;
};

function Head({ columns, mark }: { columns: readonly string[]; mark: number | undefined }) {
  return (
    <>
      <span />
      <span className={heatmapChart().cells()}>
        {columns.map((column, index) => (
          <span key={index} className={heatmapChart({ marked: index === mark }).column()}>
            {column}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * How much happened where two things meet, such as the runs of each weekday at each hour: a cell
 * for each row and column, the columns at equal widths, a cell with nothing sunk into the surface
 * and any other in one of the chart's four levels of one hue by its share of the highest, as an
 * activity strip's day; each row named at its start and each column over it, the marked one in the
 * ink. It is a figure named by its label, and a screen reader reads its values as a table. A value
 * below zero counts as nothing.
 */
export function Root({ rows, columns, values, unit, mark, ...rest }: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = heatmapChart();
  const highest = Math.max(0, ...values.flat());
  return (
    <ChartFigure
      {...rest}
      columns={columns}
      marked={mark}
      rows={rows.map((row, at) => ({
        label: row,
        cells: columns.map((_, column) =>
          quantityText({ value: values[at]?.[column] ?? 0, unit }, language),
        ),
      }))}
    >
      <div className={slots.grid()}>
        <Head columns={columns} mark={mark} />
        {rows.map((row, at) => (
          <Fragment key={at}>
            <span className={slots.row()}>{row}</span>
            <span className={slots.cells()}>
              {columns.map((_, column) => (
                <span
                  key={column}
                  data-cell=""
                  className={cn(slots.cell(), cellFill(values[at]?.[column] ?? 0, highest))}
                />
              ))}
            </span>
          </Fragment>
        ))}
      </div>
    </ChartFigure>
  );
}
