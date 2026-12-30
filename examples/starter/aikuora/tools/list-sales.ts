// What the agent can read: the sales of one month. A year has hundreds of rows, so the agent reads
// them in a script, which adds them up, and its model gets only the result.
import { tool } from "@aikuora/sdk";
import { z } from "zod/mini";

import { sales } from "../connectors/sales.ts";

const OK = 200;

const Sales = z.array(
  z.object({
    id: z.number(),
    day: z.string(),
    product: z.string(),
    city: z.string(),
    units: z.number(),
    cents: z.number(),
  }),
);

export const listSales = tool({
  name: "list_sales",
  description:
    "Lists the sales of one month of 2026, from 1 to 6. Returns an object whose `sales` is the list of rows. Each row has `id`, `day` (YYYY-MM-DD), `product`, `city`, `units`, and `cents`, the price of all its units, in cents",
  input: z.object({ month: z.number() }),
  uses: [sales.list],
  run: ({ month }, call) => {
    const answer = call(sales.list, {});
    if (answer.status !== OK) {
      throw `the sales system answered ${answer.status}`;
    }
    const of = `2026-${String(month).padStart(2, "0")}-`;
    const listed = Sales.parse(JSON.parse(answer.body));
    return { sales: listed.filter(({ day }) => day.startsWith(of)) };
  },
});
