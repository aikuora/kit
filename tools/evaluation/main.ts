// `node tools/evaluation/main.ts --agent <folder> --out <folder> [--person <command>] [--minutes <n>]`
// gives a coding agent the skill, this commit's packages and a request, and reports how it went. Exit 0
// when the agent ended by itself, 1 when it did not, 2 when the evaluation cannot run.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { evaluate } from "./container.ts";
import { play } from "./person.ts";

const USAGE =
  "usage: node tools/evaluation/main.ts --agent <folder> --out <folder> [--person <command>] [--minutes <n>]";
/** Twice what a full app takes an agent in others' published tests. */
const MINUTES = "40";

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      agent: { type: "string" },
      out: { type: "string" },
      person: { type: "string" },
      minutes: { type: "string", default: MINUTES },
    },
  });
  const minutes = Number(values.minutes);
  if (values.agent === undefined || values.out === undefined || !(minutes > 0)) {
    throw new Error(USAGE);
  }
  const out = resolve(values.out);
  const project = join(out, "project");
  const root = resolve(import.meta.dirname, "../..");
  const skills = join(root, "skills");
  if (!existsSync(skills)) throw new Error(`there is no skill to evaluate: ${skills} is missing`);
  if (existsSync(project)) throw new Error(`${project} holds another run`);
  mkdirSync(out, { recursive: true });
  const request = readFileSync(join(import.meta.dirname, "request.md"), "utf8");
  const run = await evaluate({ root, agent: resolve(values.agent), request, minutes, out });
  const questions = values.person === undefined ? [] : await play(values.person, project, request);
  const report = { ...run, questions };
  writeFileSync(join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${run.result} after ${run.seconds} s: ${join(out, "report.json")}\n`);
  return run.result === "ended" ? 0 : 1;
}

try {
  process.exitCode = await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
}
