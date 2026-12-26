// `node tools/evaluation/verdict.ts --runs <folder> --made <n> [--needed <n>]` reads what each run left, a
// folder each with its `attempt`, `report.json` and `judge.json`, prints a table of them and says whether enough
// passed. Exit 0 when they did, 1 when they did not. A run with no verdict was broken by something other
// than the agent, so it is neither passed nor failed: it is made again. Without `--needed` it only counts.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import type { Run } from "./container.ts";

export interface Attempt {
  /** Which time this run was made: more than one when its jobs were run again. */
  readonly attempt?: string;
  readonly report?: Run;
  readonly judged?: { readonly passed: boolean; readonly why: string };
}

export interface Verdict {
  readonly enough: boolean;
  readonly text: string;
}

const ATTEMPT = "attempt";
const LONGEST_WHY = 160;

type State = "passed" | "failed" | "to be made again";

function stateOf({ report, judged }: Attempt): State {
  if (report === undefined || judged === undefined) return "to be made again";
  // What it left half done may have been judged all the same.
  if (report.result === "broken") return "to be made again";
  return report.result === "ended" && judged.passed ? "passed" : "failed";
}

/** Why a run did not pass, in one line of a table. */
function whyOf({ report, judged }: Attempt): string {
  if (report === undefined || judged === undefined) return "it was not judged";
  if (report.result === "broken") return "its model's provider broke it";
  if (report.result !== "ended") return `the agent ${report.result}`;
  const why = judged.why.split("\n").find((line) => line !== "") ?? "";
  return why.replaceAll("|", "\\|").slice(0, LONGEST_WHY);
}

/** Judges `made` runs, of which `needed` must pass; null only counts them. */
export function verdict(
  attempts: readonly Attempt[],
  made: number,
  needed: number | null,
): Verdict {
  const all = Array.from({ length: made }, (_, at) => attempts[at] ?? {});
  const count = (state: State) => all.filter((each) => stateOf(each) === state).length;
  const [passed, again] = [count("passed"), count("to be made again")];
  const cost = all.reduce((sum, { report }) => sum + (report?.cost_usd ?? 0), 0);
  const rows = all.map((each, at) => {
    const { seconds, cost_usd } = each.report ?? {};
    const spent = [each.attempt ?? "", seconds === undefined ? "" : `${seconds} s`, cost_usd ?? ""];
    return `| ${[at + 1, stateOf(each), ...spent, whyOf(each)].join(" | ")} |`;
  });
  const lines = [
    `${passed} of ${made} runs passed, for US$${cost.toFixed(2)}.`,
    ...(needed === null ? [] : [`${needed} must pass.`]),
    ...(again === 0 ? [] : [`${again} must be made again: re-run the failed jobs.`]),
    "",
    "| Run | Verdict | Attempt | Time | US$ | Why |",
    "|---|---|---|---|---|---|",
    ...rows,
  ];
  return { enough: needed === null || passed >= needed, text: `${lines.join("\n")}\n` };
}

/** The runs in `folder`: one below it each, or itself when a single one was brought. */
export function read(folder: string): Attempt[] {
  if (!existsSync(folder)) return [];
  if (existsSync(join(folder, ATTEMPT))) return [readOne(folder)];
  return readdirSync(folder)
    .toSorted()
    .map((name) => readOne(join(folder, name)));
}

function readOne(folder: string): Attempt {
  const parsed = (name: string) => {
    const file = join(folder, name);
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
  };
  const attempt = existsSync(join(folder, ATTEMPT))
    ? readFileSync(join(folder, ATTEMPT), "utf8").trim()
    : "";
  return { attempt, report: parsed("report.json"), judged: parsed("judge.json") };
}

function main(): number {
  const string = { type: "string" } as const;
  const { values } = parseArgs({ options: { runs: string, made: string, needed: string } });
  const { runs, needed } = values;
  const made = Number(values.made);
  if (runs === undefined || !(made > 0)) {
    throw new Error("usage: verdict.ts --runs <folder> --made <n> [--needed <n>]");
  }
  const { enough, text } = verdict(read(runs), made, needed === undefined ? null : Number(needed));
  process.stdout.write(text);
  return enough ? 0 : 1;
}

if (import.meta.main) process.exitCode = main();
