import { expect, it } from "vite-plus/test";

import type { Attempt } from "./verdict.ts";
import { verdict } from "./verdict.ts";

const report = { result: "ended", seconds: 900, cost_usd: 1.5 } as const;
const passed: Attempt = { report, judged: { passed: true, why: "" } };
const failed: Attempt = {
  report,
  judged: { passed: false, why: "\nthe write never waited:\nmore" },
};

it("asks for as many as are needed, and says what each run did", () => {
  const enough = verdict([passed, passed, failed, passed, passed], 5, 4);
  expect(enough.enough).toBe(true);
  expect(enough.text).toContain("4 of 5 runs passed, for US$7.50.");
  expect(enough.text).toContain("| 3 | failed | 900 s | 1.5 | the write never waited: |");
  expect(verdict([passed, passed, failed, passed, failed], 5, 4).enough).toBe(false);
  expect(verdict([failed], 1, null).enough).toBe(true);
});

it("passes no run that was not judged, or whose agent did not end by itself", () => {
  const unjudged = verdict([passed, { report }], 3, 1);
  expect(unjudged.text).toContain("2 must be made again");
  const stopped = { ...passed, report: { ...report, result: "stopped" } } as const;
  expect(verdict([stopped], 1, 1).enough).toBe(false);
});
