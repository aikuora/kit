// A program that runs `aikuora dev` in place of a terminal, as short as one can be: it prints each
// thing it is told and sends what the person types. It needs Node alone. In the folder that holds
// `aikuora/`:
//
//   node <kit>/tools/application/main.ts [aikuora]
//
// A line answers the oldest question when it is `y` or `n`. When that is a list of calls, the ids after
// `y`, as in `y write-2`, take those calls out. `/approve` shows the questions again, `/stop` stops the
// engine, and any other line is a message to the agent.

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

type Message = {
  id?: number | null;
  method?: string;
  params?: { id?: string; kind?: string; question?: string };
  result?: unknown;
  error?: { message: string };
};

const [command = "aikuora"] = process.argv.slice(2);
// Its own words, as why it could not start, come out of its standard error.
const run = spawn(command, ["dev", "--stdio"], { stdio: ["pipe", "pipe", "inherit"] });
/** The questions that wait for the person and the kind of each, the oldest first. */
const questions = new Map<string, string | undefined>();
let requests = 0;

function ask(method: string, params: object = {}): void {
  requests += 1;
  run.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: requests, method, params })}\n`);
}

function told({ method, params, result, error }: Message): void {
  if (method === "question" && params?.id !== undefined) questions.set(params.id, params.kind);
  if (method === "settled" && params?.question !== undefined) questions.delete(params.question);
  if (method !== undefined) console.log(method, JSON.stringify(params));
  else if (error !== undefined) console.log("refused:", error.message);
  else console.log("done:", JSON.stringify(result));
}

function typed(line: string): void {
  const [[question, kind] = []] = questions;
  const [answer, ...ids] = line.split(" ");
  const list = kind === "calls";
  if (line === "/stop") ask("stop");
  else if (line === "/approve") ask("offer");
  else if (question !== undefined && (/^[yn]$/.test(line) || (list && answer === "y")))
    ask("answer", { question, approve: answer === "y", ...(list && { taken_out: ids }) });
  else if (line !== "") ask("say", { text: line });
}

ask("initialize", { versions: [1] });
createInterface({ input: run.stdout }).on("line", (line) => told(JSON.parse(line)));
// The end of its input stops the engine too, so nothing goes on without this program.
const person = createInterface({ input: process.stdin });
person.on("line", (line) => typed(line.trim())).on("close", () => run.stdin.end());
run.stdin.on("error", () => person.close());
run.on("error", (error) => {
  console.error(`${command} did not start: ${error.message}`);
  process.exitCode = 1;
  person.close();
});
run.on("exit", (code) => {
  process.exitCode = code ?? 1;
  person.close();
  process.stdin.destroy();
});
