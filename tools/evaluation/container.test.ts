import { expect, it } from "vite-plus/test";

import { costOf } from "./container.ts";

it("reads what an agent cost from the last line it prints, and only from there", () => {
  expect(costOf('working\n{"cost_usd": 1.48}\n')).toBe(1.48);
  expect(costOf('{"cost_usd": 1.48}\ndone\n')).toBeNull();
  expect(costOf('{"cost_usd": "much"}')).toBeNull();
  expect(costOf("null")).toBeNull();
  expect(costOf("")).toBeNull();
});
