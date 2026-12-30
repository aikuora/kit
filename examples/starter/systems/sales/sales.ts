// 500 sales of a shop that does not exist, from January to June of 2026, the same ones every time.

export interface Sale {
  readonly id: number;
  /** The day, as `2026-03-14`. */
  readonly day: string;
  readonly product: string;
  readonly city: string;
  readonly units: number;
  /** What the units cost together, in cents. */
  readonly cents: number;
}

const COUNT = 500;
const PRODUCTS = [
  { name: "desk", cents: 24_900 },
  { name: "chair", cents: 11_950 },
  { name: "lamp", cents: 3_475 },
  { name: "shelf", cents: 7_825 },
];
const CITIES = ["Bogota", "Lima", "Quito", "Santiago", "Montevideo"];
const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST = Date.UTC(2026, 0, 1);
/** From January 1 to June 30. */
const DAYS = 181;
const MOST_UNITS = 6;

/** Numbers that look random and never change: a linear congruential generator. */
function numbers(seed: number): (below: number) => number {
  let last = seed;
  return (below) => {
    last = (Math.imul(last, 1_664_525) + 1_013_904_223) >>> 0;
    return Math.floor((last / 2 ** 32) * below);
  };
}

function made(): Sale[] {
  const next = numbers(2026);
  const rows = Array.from({ length: COUNT }, () => {
    const { name, cents } = PRODUCTS[next(PRODUCTS.length)]!;
    const day = new Date(FIRST + next(DAYS) * DAY_MS).toISOString().slice(0, 10);
    const units = 1 + next(MOST_UNITS);
    return { day, product: name, city: CITIES[next(CITIES.length)]!, units, cents: units * cents };
  });
  return rows
    .sort((one, other) => one.day.localeCompare(other.day))
    .map((row, index) => ({ id: index + 1, ...row }));
}

export const SALES: readonly Sale[] = made();
