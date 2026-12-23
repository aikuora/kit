/**
 * What a number counts, each a closed unit whose words come from `Intl` in the person's language:
 * `count`, how many of something, whole up to ten thousand, as "1000", and compact past it, as
 * "31 mil"; `duration`, a span in seconds, in the largest unit it fills, as "14 s", "3 min" or
 * "4,2 h"; `bytes`, a size in the units of the SI, a kilobyte being a thousand bytes, as "412 kB";
 * and `percent`, a share from 0 to 1, as "61 %".
 */
export const quantityUnits = ["count", "duration", "bytes", "percent"] as const;
export type QuantityUnit = (typeof quantityUnits)[number];

/**
 * Whether a value of `unit` is never split, as a count and bytes are, so nothing reads between two
 * whole ones: a chart names such an axis only at whole values.
 */
export function isWhole(unit: QuantityUnit): boolean {
  return unit === "count" || unit === "bytes";
}

/** A number in its unit. */
export type QuantityValue = {
  value: number;
  unit: QuantityUnit;
};

/** `quantity` as the person reads it in `language`, a BCP 47 tag. */
export function quantityText({ value, unit }: QuantityValue, language: string): string {
  switch (unit) {
    case "count":
      return new Intl.NumberFormat(
        language,
        Math.abs(value) < 10_000 ? { maximumFractionDigits: 0 } : { notation: "compact" },
      ).format(value);
    case "duration":
      // In milliseconds, the smallest step, so what takes less than a second, such as a test,
      // reads as "12 ms" and never as "0 s".
      return scaled(value * 1000, durations, language);
    case "bytes":
      return scaled(value, sizes, language);
    case "percent":
      return new Intl.NumberFormat(language, {
        style: "percent",
        maximumFractionDigits: Math.abs(value) < 0.1 ? 1 : 0,
      }).format(value);
  }
}

// Each step of a duration from the millisecond, and how many of the one before it make it.
const durations = [
  ["millisecond", 1],
  ["second", 1000],
  ["minute", 60],
  ["hour", 60],
  ["day", 24],
] as const;

const sizes = [
  ["byte", 1],
  ["kilobyte", 1000],
  ["megabyte", 1000],
  ["gigabyte", 1000],
  ["terabyte", 1000],
] as const;

/**
 * How a chart's axis says each of its values: all in the unit the largest of `ticks` takes, so an
 * axis reads in one unit, as "0 min", "3,3 min" and "10 min", and never names its zero, or a value
 * under the next step, in a smaller unit, as "0 ms". A count and a percent read as `quantityText`
 * says each.
 */
export function axisQuantityText(
  ticks: readonly number[],
  unit: QuantityUnit,
  language: string,
): (value: number) => string {
  const largest = Math.max(0, ...ticks.map(Math.abs));
  switch (unit) {
    case "duration": {
      const step = stepOf(largest * 1000, durations);
      return (value) => said((value * 1000) / step.divisor, step.unit, language);
    }
    case "bytes": {
      const step = stepOf(largest, sizes);
      return (value) => said(value / step.divisor, step.unit, language);
    }
    case "count":
    case "percent":
      return (value) => quantityText({ value, unit }, language);
  }
}

// `value` in the largest of `steps` it fills at least once, with a decimal under ten, as "4,2 h",
// save a byte, which is never split and is said in its long word, as "38 bytes".
function scaled(
  value: number,
  steps: readonly [readonly [string, 1], ...(readonly [string, number])[]],
  language: string,
): string {
  const step = stepOf(value, steps);
  return said(value / step.divisor, step.unit, language);
}

// The largest of `steps` `value` fills at least once, and how many of the first make one of it. A
// unit is filled by the amount rounded as it would be shown, so 59.6 seconds are "1 min" and never
// "60 s".
function stepOf(
  value: number,
  [[first], ...steps]: readonly [readonly [string, 1], ...(readonly [string, number])[]],
): { unit: string; divisor: number } {
  let amount = value;
  let unit: string = first;
  let divisor = 1;
  for (const [next, factor] of steps) {
    if (shown(amount, unit) < factor) {
      break;
    }
    amount /= factor;
    divisor *= factor;
    unit = next;
  }
  return { unit, divisor };
}

function said(amount: number, unit: string, language: string): string {
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit,
    unitDisplay: unit === "byte" ? "long" : "short",
    maximumFractionDigits: fractionDigits(amount, unit),
  }).format(amount);
}

function fractionDigits(amount: number, unit: string): number {
  return Math.abs(amount) < 10 && unit !== "byte" ? 1 : 0;
}

// How much of `unit` the person reads for `amount`, rounded to the digits it is shown with.
function shown(amount: number, unit: string): number {
  const scale = 10 ** fractionDigits(amount, unit);
  return Math.round(Math.abs(amount) * scale) / scale;
}
