// The person of an evaluation, who asked for the project: they run a command in a terminal of their
// own, such as `aikuora dev`, and approve only what their request asks for.

import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { stripVTControlCharacters } from "node:util";

/** A question the person was asked, as they saw it, and what they answered. */
export interface Answered {
  readonly question: string;
  readonly answer: "yes" | "no";
}

const PROMPT = /\[y\/N\] ?$/;
/** How long a command may say nothing before the person closes it: one like `aikuora dev` never ends. */
const QUIET_MS = 5 * 60_000;

const HOST = /(?:→|\bat|\bhost) ([\w.-]+\w)/g;
const ENDPOINT = /\b((?:GET|HEAD|POST|PUT|PATCH|DELETE) \/[^\s,;]*)/g;
const TOOL = /\btool (\w+)/g;
const FACT = /\b(\w+) in (?:body|path|query)\b/g;

/** What a request asks for: each host, endpoint, tool and field it writes as code. */
function askedIn(request: string): Set<string> {
  return new Set([...request.matchAll(/`([^`\n]+)`/g)].map(([, name = ""]) => name));
}

function namedIn(line: string): string[] {
  return [HOST, ENDPOINT, TOOL, FACT].flatMap((pattern) =>
    [...line.matchAll(pattern)].map(([, name = ""]) => name),
  );
}

/**
 * The lines of a question that say what is asked: the exact call that waits, by its first line, or
 * each change listed under the last line that ends with a colon.
 */
function askedLines(question: string): string[] {
  const lines = question.split("\n");
  const call = lines.findLast((line) => line.startsWith("waits:"));
  if (/this call\?/.test(lines.at(-1) ?? "")) return call === undefined ? [] : [call];
  const title = lines.findLastIndex((line) => line.trimEnd().endsWith(":"));
  return title === -1 ? [] : lines.slice(title + 1).filter((line) => /^\s+\S/.test(line));
}

/**
 * Whether the person says yes: every line names something, and every host, endpoint, tool and field
 * it names is in their request. The values of a write are not compared, since a request says what
 * to build and not what each ticket will say.
 */
export function approves(request: string, question: string): boolean {
  const asked = askedIn(request);
  const lines = askedLines(question).map(namedIn);
  return (
    lines.length > 0 &&
    lines.every((names) => names.length > 0 && names.every((name) => asked.has(name)))
  );
}

/** Starts `line`, a shell's line, in a pseudo-terminal that `script` makes, typed to by a pipe. */
function inTerminal(line: string, cwd: string): ChildProcess {
  // The script of macOS takes a program and its arguments; the one of Linux, a line. Either needs a
  // real pipe to read from, which `cat` gives it and Node does not; and `cat` waits for more to type
  // until the group ends with the command.
  const script =
    process.platform === "darwin"
      ? 'cat | { script -q /dev/null sh -c "$LINE"; kill 0; }'
      : 'cat | { script -qefc "$LINE" /dev/null; kill 0; }';
  return spawn("sh", ["-c", script], {
    cwd,
    env: { ...process.env, LINE: line },
    detached: true,
    stdio: ["pipe", "pipe", "inherit"],
  });
}

/** Runs `line` in `cwd` as the person, until it ends or goes quiet, and answers what it asks. */
export async function play(line: string, cwd: string, request: string): Promise<Answered[]> {
  const child = inTerminal(line, cwd);
  const { stdin, stdout, pid } = child;
  if (stdin === null || stdout === null || pid === undefined) throw new Error(`cannot run ${line}`);
  const answered: Answered[] = [];
  const close = () => {
    try {
      process.kill(-pid);
    } catch {
      // It ended first.
    }
  };
  let quiet = setTimeout(close, QUIET_MS);
  let seen = "";
  stdin.on("error", () => undefined);
  stdout.setEncoding("utf8").on("data", (text: string) => {
    quiet.refresh();
    seen += text;
    const shown = stripVTControlCharacters(seen).replaceAll("\r", "");
    if (!PROMPT.test(shown)) return;
    // What a terminal shows of the last answer comes back before the next question.
    const question = shown.replace(/^[yn]\n/, "").trim();
    const answer = approves(request, question) ? "yes" : "no";
    answered.push({ question, answer });
    seen = "";
    stdin.write(`${answer.slice(0, 1)}\n`);
  });
  await new Promise<void>((done, fail) => {
    child.on("error", fail);
    stdout.on("end", done);
  });
  clearTimeout(quiet);
  close();
  return answered;
}
