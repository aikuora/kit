// Ten questions over the starter's 500 sales: each with the script a model could answer it with, and
// the exact answer, worked out here from the same rows.

import { SALES } from "../../examples/starter/systems/sales/sales.ts";
import type { Sale } from "../../examples/starter/systems/sales/sales.ts";

/** A question: what is asked, the script that answers it, and the value it has to give. */
export interface Question {
  readonly asks: string;
  readonly script: string;
  readonly expected: unknown;
}

const READ = 'sales = [s for m in range(1, 7) for s in list_sales(month=m)["sales"]]';

function sum(rows: readonly Sale[], of: (sale: Sale) => number): number {
  return rows.reduce((total, sale) => total + of(sale), 0);
}

/** The rows by what `key` gives of each. */
function by(key: (sale: Sale) => string): [string, Sale[]][] {
  const groups = new Map<string, Sale[]>();
  for (const sale of SALES) groups.set(key(sale), [...(groups.get(key(sale)) ?? []), sale]);
  return [...groups].sort(([one], [other]) => (one < other ? -1 : 1));
}

/** The name with the most cents, the first by name of two with as many. */
function most(key: (sale: Sale) => string): string {
  const totals = by(key).map(([name, rows]) => ({ name, cents: sum(rows, ({ cents }) => cents) }));
  return totals.reduce((best, each) => (each.cents > best.cents ? each : best)).name;
}

const cents = SALES.map((sale) => sale.cents).sort((one, other) => one - other);
const days = by(({ day }) => day);
const longest = Math.max(
  ...days.slice(1).map(([day], index) => {
    return (Date.parse(day) - Date.parse(days[index]?.[0] ?? day)) / 86_400_000;
  }),
);

export const QUESTIONS: readonly Question[] = [
  {
    asks: "How much was sold in all, in cents?",
    script: 'sum(s["cents"] for s in sales)',
    expected: sum(SALES, (sale) => sale.cents),
  },
  {
    asks: "How many units of each product were sold?",
    script:
      'from collections import Counter\nc = Counter()\nfor s in sales:\n    c[s["product"]] += s["units"]\ndict(sorted(c.items()))',
    expected: Object.fromEntries(
      by(({ product }) => product).map(([name, rows]) => [name, sum(rows, ({ units }) => units)]),
    ),
  },
  {
    asks: "Which city bought the most, by price?",
    script:
      'from collections import Counter\nc = Counter()\nfor s in sales:\n    c[s["city"]] += s["cents"]\nmin(c, key=lambda name: (-c[name], name))',
    expected: most(({ city }) => city),
  },
  {
    asks: "What is the median sale, in cents, the lower of the two in the middle?",
    script: 'import statistics\nstatistics.median_low(s["cents"] for s in sales)',
    expected: cents[SALES.length / 2 - 1],
  },
  {
    asks: "How many sales did Lima have in March?",
    script: 'len([s for s in list_sales(month=3)["sales"] if s["city"] == "Lima"])',
    expected: SALES.filter(({ day, city }) => day.startsWith("2026-03") && city === "Lima").length,
  },
  {
    asks: "Which day had the most sales, the first one of several?",
    script:
      'from collections import Counter\nc = Counter(s["day"] for s in sales)\nmin(c, key=lambda day: (-c[day], day))',
    expected: days.reduce((best, each) => (each[1].length > best[1].length ? each : best))[0],
  },
  {
    asks: "What is the longest time, in days, between two days with sales?",
    script:
      'from datetime import date\nd = sorted({date.fromisoformat(s["day"]) for s in sales})\nmax((b - a).days for a, b in zip(d, d[1:]))',
    expected: longest,
  },
  {
    asks: "How many sales were on a weekend?",
    script:
      'from datetime import date\nsum(date.fromisoformat(s["day"]).weekday() >= 5 for s in sales)',
    expected: SALES.filter(({ day }) => [0, 6].includes(new Date(day).getUTCDay())).length,
  },
  {
    asks: "How much was sold each month, in cents?",
    script: '[sum(s["cents"] for s in sales if s["day"][5:7] == f"{m:02d}") for m in range(1, 7)]',
    expected: by(({ day }) => day.slice(0, 7)).map(([, rows]) => sum(rows, (sale) => sale.cents)),
  },
  {
    asks: "Which are the three largest sales, by id, the lowest id first of two as large?",
    script: '[s["id"] for s in sorted(sales, key=lambda s: (-s["cents"], s["id"]))[:3]]',
    expected: [...SALES]
      .sort((one, other) => other.cents - one.cents || one.id - other.id)
      .slice(0, 3)
      .map(({ id }) => id),
  },
].map((question) => ({ ...question, script: `${READ}\n${question.script}` }));
