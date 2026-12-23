import type { ReactElement, ReactNode } from "react";

import { useLocale } from "../../locale/index.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Hidden } from "../hidden/index.ts";
import { seriesFill, step } from "./marks.tsx";

/**
 * A row of a chart's table: its name, a cell per column, whether it is the day of now, and whether
 * it is the one that matters.
 */
export interface ChartRow {
  label: string;
  cells: readonly string[];
  current?: boolean | undefined;
  marked?: boolean | undefined;
}

export type ChartFigureProps = Omit<PartProps<"figure">, "children"> & {
  label: string;
  columns: readonly string[];
  rows: readonly ChartRow[];
  marked?: number | undefined;
  legend?: readonly string[] | undefined;
  children: ReactNode;
};

/** A chart as a page holds it: a column of what it draws, its legend centered under it. */
export const figureLook = "ak:m-0 ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-2 ak:font-ui";

/**
 * A chart as a page holds it: a `figure` named by `label`, what it draws, which a screen reader
 * skips, its legend when it has more than one series, and, read in its place, a table of its
 * values, each series a row and each category a column, said in the person's language; the column
 * `marked` is the one that matters, said by `aria-current`, as is a row that is `marked`, and a row
 * that is `current` is the day of now.
 */
export function ChartFigure({
  label,
  columns,
  rows,
  marked,
  legend,
  children,
  ...rest
}: ChartFigureProps): ReactElement {
  return usePart("figure", figureLook, rest, {
    "aria-label": label,
    children: (
      <>
        <div aria-hidden="true" className="ak:min-w-0">
          {children}
        </div>
        {legend === undefined || legend.length < 2 ? null : <Legend labels={legend} />}
        <ValuesTable columns={columns} rows={rows} marked={marked} />
      </>
    ),
  });
}

function ValuesTable({
  columns,
  rows,
  marked,
}: Pick<ChartFigureProps, "columns" | "rows" | "marked">) {
  return (
    // In a box hidden around it, since a table grows to its content and ignores a width of its own.
    <Hidden render={<div />}>
      <table>
        <thead>
          <tr>
            <td />
            {columns.map((column, index) => (
              <th key={index} scope="col" aria-current={index === marked ? "true" : undefined}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <th scope="row" aria-current={rowCurrent(row)}>
                {row.label}
              </th>
              {row.cells.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Hidden>
  );
}

// What a row's name says of it: the day of now, or the one that matters.
function rowCurrent({ current, marked }: ChartRow): "date" | "true" | undefined {
  if (current === true) {
    return "date";
  }
  return marked === true ? "true" : undefined;
}

// A legend sits 16 px under what it names, the figure's gap and its own margin, its names centered.
const legendLook =
  "ak:mx-0 ak:mt-ui-2 ak:mb-0 ak:flex ak:list-none ak:flex-wrap ak:justify-center ak:gap-x-ui-5 ak:gap-y-ui-1 ak:p-0 ak:font-ui ak:text-meta ak:text-muted";
const legendItem = "ak:inline-flex ak:items-center ak:gap-ui-1";

/** The dot of a series in its color, beside its name in a legend. */
function Dot({ place }: { place: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 8" className="ak:size-2 ak:shrink-0 ak:overflow-visible">
      <circle cx={4} cy={4} r={4} className={seriesFill[step(place)]} />
    </svg>
  );
}

/** The name of each series beside a dot of its color, for whoever sees the chart. */
export function Legend({ labels }: { labels: readonly string[] }): ReactElement {
  return (
    <ul aria-hidden="true" className={legendLook}>
      {labels.map((label, index) => (
        <li key={index} className={legendItem}>
          <Dot place={index} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** A part of a whole: its `key`, its `label` as the person reads it, and its value. */
export interface ChartPart {
  key: string;
  label: string;
  value: number;
}

/** Each part's share of the whole of `parts`, none below zero, and zero for an empty whole. */
export function shareOf(parts: readonly ChartPart[]): (value: number) => number {
  const whole = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  return (value) => (whole === 0 ? 0 : Math.max(0, value) / whole);
}

/**
 * The legend of a whole's parts, shared by a segmented bar and a pie: each part's dot in its color,
 * its label and its share, and, for a screen reader, its value in `unit`.
 */
export function ShareLegend({
  parts,
  unit,
}: {
  parts: readonly ChartPart[];
  unit: QuantityUnit;
}): ReactElement {
  const { language } = useLocale();
  const share = shareOf(parts);
  return (
    <ul className={legendLook}>
      {parts.map((part, index) => (
        <li key={part.key} className={legendItem}>
          <Dot place={index} />
          {/* The spaces, which a flex row does not draw, keep each word apart when read. */}
          {part.label}{" "}
          <span className="ak:font-code ak:text-ink">
            {quantityText({ value: share(part.value), unit: "percent" }, language)}
          </span>{" "}
          <Hidden>{quantityText({ value: part.value, unit }, language)}</Hidden>
        </li>
      ))}
    </ul>
  );
}
