import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, it } from "vite-plus/test";

import type { Attempt } from "./verdict.ts";
import { read, verdict } from "./verdict.ts";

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
  expect(enough.text).toContain("| 3 | failed |  | 900 s | 1.5 | the write never waited: |");
  expect(verdict([passed, passed, failed, passed, failed], 5, 4).enough).toBe(false);
  expect(verdict([failed], 1, null).enough).toBe(true);
});

it("passes no run that was not judged, or whose agent did not end by itself", () => {
  const unjudged = verdict([passed, { report }], 3, 1);
  expect(unjudged.text).toContain("2 must be made again");
  const broken = { ...failed, report: { ...report, result: "broken" } } as const;
  const again = verdict([broken], 1, 1);
  expect(again.enough).toBe(false);
  expect(again.text).toContain("1 must be made again");
  expect(again.text).toContain("its model's provider broke it");
  const stopped = { ...passed, report: { ...report, result: "stopped" } } as const;
  expect(verdict([stopped], 1, 1).enough).toBe(false);
});

it("reads one run a folder, and a single one that has none of its own", () => {
  const folder = mkdtempSync(join(tmpdir(), "aikuora-verdict-"));
  const leave = (into: string) => {
    mkdirSync(into, { recursive: true });
    writeFileSync(join(into, "attempt"), "2\n");
    writeFileSync(join(into, "report.json"), JSON.stringify(passed.report));
    writeFileSync(join(into, "judge.json"), JSON.stringify(passed.judged));
  };
  leave(join(folder, "five/run-1"));
  leave(join(folder, "five/run-2"));
  leave(join(folder, "one"));
  expect(read(join(folder, "five"))).toEqual([
    { attempt: "2", ...passed },
    { attempt: "2", ...passed },
  ]);
  expect(read(join(folder, "one"))).toEqual([{ attempt: "2", ...passed }]);
  expect(read(join(folder, "none"))).toEqual([]);
  rmSync(folder, { recursive: true });
});
