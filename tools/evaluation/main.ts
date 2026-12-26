// `node tools/evaluation/main.ts --agent <folder> --out <folder> [--aikuora <Linux program>]
// [--without-skill] [--person <command>] [--minutes <n>]` gives a coding agent the skill, this commit's
// packages and a request, and reports how it went. Exit 0 when the agent ended by itself, 1 when it did
// not, 2 when the evaluation cannot run or the agent's provider broke it.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { evaluate } from "./container.ts";
import type { Task } from "./container.ts";
import { modelOf } from "./model.ts";
import { play } from "./person.ts";

const USAGE =
  "usage: node tools/evaluation/main.ts --agent <folder> --out <folder> [--aikuora <Linux program>] [--without-skill] [--person <command>] [--minutes <n>]";
/** Twice what a full app takes an agent in others' published tests. */
const MINUTES = "40";

/** What the command line asks for: the agent's task, and the command its person runs. */
function asked(): { task: Task; person: string | undefined } {
  const string = { type: "string" } as const;
  const { values } = parseArgs({
    options: {
      agent: string,
      out: string,
      aikuora: string,
      "without-skill": { type: "boolean", default: false },
      person: string,
      minutes: { type: "string", default: MINUTES },
    },
  });
  const minutes = Number(values.minutes);
  if (values.agent === undefined || values.out === undefined || !(minutes > 0)) {
    throw new Error(USAGE);
  }
  const agent = resolve(values.agent);
  const task: Task = {
    root: resolve(import.meta.dirname, "../.."),
    agent,
    model: modelOf(agent),
    aikuora: values.aikuora && resolve(values.aikuora),
    skill: !values["without-skill"],
    request: readFileSync(join(import.meta.dirname, "request.md"), "utf8"),
    minutes,
    out: resolve(values.out),
  };
  return { task, person: values.person };
}

/** Fails before anything is spent when the run could not be made, or would write over another. */
function prepare({ root, skill, out }: Task): void {
  const skills = join(root, "skills");
  if (skill && !existsSync(skills)) {
    throw new Error(`there is no skill to evaluate: ${skills} is missing`);
  }
  const project = join(out, "project");
  if (existsSync(project)) throw new Error(`${project} holds another run`);
  mkdirSync(out, { recursive: true });
}

/** The exit that each end of a run gives. */
const EXITS = { ended: 0, failed: 1, stopped: 1, broken: 2 } as const;

async function main(): Promise<number> {
  const { task, person } = asked();
  prepare(task);
  const { out, request, skill } = task;
  const run = await evaluate(task);
  const questions = person === undefined ? [] : await play(person, join(out, "project"), request);
  const report = { ...run, skill, questions };
  writeFileSync(join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${run.result} after ${run.seconds} s: ${join(out, "report.json")}\n`);
  return EXITS[run.result];
}

try {
  process.exitCode = await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
}
