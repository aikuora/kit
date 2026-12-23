import type { ReactElement } from "react";

import { useLocale } from "../../locale/index.ts";
import { ChartFigure, cellFill } from "../../primitives/chart/index.ts";
import { cn } from "../../utils/cn.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { calendarHeatmap } from "./calendar-heatmap.variants.ts";
import { dateOf, dayOf, nextDay, weekStart } from "./days.ts";
import type { CalendarDate, CalendarPeriod } from "./days.ts";

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What is counted each day, which names the figure. */
  label: string;
  /** The days it shows, from `from` to `to`, both in, each as `YYYY-MM-DD`. */
  period: CalendarPeriod;
  /** How much each day held, by its `YYYY-MM-DD`; a day missing held nothing. */
  days: Readonly<Partial<Record<CalendarDate, number>>>;
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /** The word of what the values count, such as "Runs", which heads them for a screen reader. */
  measure: string;
  /** The day of now, as `YYYY-MM-DD`, which whoever draws the chart knows. */
  today: CalendarDate;
};

/** Every day from the start of the week that holds `from` to `to`. */
function shownDays(period: CalendarPeriod, language: string): Date[] {
  const end = dateOf(period.to);
  const shown: Date[] = [];
  for (let day = weekStart(period.from, language); day <= end; day = nextDay(day)) {
    shown.push(day);
  }
  return shown;
}

// A month is named over the week that holds its first day, and the first week names its month when
// no other starts within two weeks, so two names never meet.
function Months({ shown, language }: { shown: readonly Date[]; language: string }) {
  const month = new Intl.DateTimeFormat(language, { month: "short" });
  const soon = shown.slice(7, 21).some((day) => day.getDate() === 1);
  return Array.from({ length: Math.ceil(shown.length / 7) }, (_, week) => {
    const first = shown.slice(week * 7, week * 7 + 7).find((day) => day.getDate() === 1);
    const named = first ?? (week === 0 && !soon ? shown[0] : undefined);
    return (
      <span key={week} className={calendarHeatmap().month()}>
        {named === undefined ? "" : month.format(named)}
      </span>
    );
  });
}

/**
 * How much happened each day of a period, such as the runs of three months: a square per day, a
 * column per week from the day the language's region starts it on and a row per weekday, each in
 * one of the chart's four levels of one hue by its share of the busiest day, or sunk into the surface
 * with nothing; over the weeks, the name of each month where it starts; today outlined in the ink.
 * It is a figure named by its label, and a screen reader reads a table of the days that held
 * something, and of today, said as the day of now, each by its whole date.
 */
export function Root({ period, days, unit, measure, today, ...rest }: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = calendarHeatmap();
  const shown = shownDays(period, language);
  const busiest = Math.max(0, ...Object.values(days).map((value) => value ?? 0));
  const whole = new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  // The days that held something, and today, which a screen reader finds as the day of now.
  const held = shown.filter(
    (day) => dayOf(day) >= period.from && ((days[dayOf(day)] ?? 0) > 0 || dayOf(day) === today),
  );
  return (
    <ChartFigure
      {...rest}
      columns={[measure]}
      rows={held.map((day) => ({
        label: whole.format(day),
        cells: [quantityText({ value: days[dayOf(day)] ?? 0, unit }, language)],
        current: dayOf(day) === today,
      }))}
    >
      <div className={slots.root()}>
        <span className={slots.months()}>
          <Months shown={shown} language={language} />
        </span>
        <span className={slots.days()}>
          {shown.map((day) => {
            const key = dayOf(day);
            const outside = key < period.from || key > period.to;
            return (
              <span
                key={key}
                data-day={key}
                className={cn(
                  calendarHeatmap({ outside, today: key === today }).day(),
                  outside ? "" : cellFill(days[key] ?? 0, busiest),
                )}
              />
            );
          })}
        </span>
      </div>
    </ChartFigure>
  );
}
