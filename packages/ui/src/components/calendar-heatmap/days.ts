/**
 * A day of the person's calendar, as `YYYY-MM-DD`: a date and never an instant, so neither a time
 * zone nor the clock of whoever draws it changes which day it is.
 */
export type CalendarDate = `${number}-${number}-${number}`;

/** The days from `from` to `to`, both in; one day is a period whose ends are the same. */
export interface CalendarPeriod {
  from: CalendarDate;
  to: CalendarDate;
}

/** The `CalendarDate` of a day, from its local date. */
export function dayOf(date: Date): CalendarDate {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` as CalendarDate;
}

/** A `CalendarDate` as the local date at its start. */
export function dateOf(day: CalendarDate): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

/** The day after `day`. */
export function nextDay(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
}

// The day the week starts on in `language`'s region, as `Intl` knows it, Monday where it does not.
function firstWeekday(language: string): number {
  const locale = new Intl.Locale(language) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const first = locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay ?? 1;
  return first % 7;
}

/** The first day of the week that holds `day`, the week starting where `language`'s region starts it. */
export function weekStart(day: CalendarDate, language: string): Date {
  const date = dateOf(day);
  const back = (date.getDay() - firstWeekday(language) + 7) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - back);
}
