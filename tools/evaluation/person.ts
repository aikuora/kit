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

/** All a command gets of this machine's variables: none that could hold a key of the evaluation's. */
const VARIABLES = [
  "PATH",
  "HOME",
  "USER",
  "LANG",
  "TERM",
  "TMPDIR",
  "DOCKER_HOST",
  "DOCKER_CONTEXT",
];

const PROMPT = /\[y\/N\] ?$/;
/** How long a command may say nothing before the person closes it: one like `aikuora dev` never ends. */
const QUIET_MS = 5 * 60_000;

// A version's changes, as `aikuora` lists them. Each is read whole: a path may hold any character but
// a space, so half of one could pass for another.
const CONNECTOR = /^\s+\+ connector \w+ → (\S+) \(credential: \w+\)$/;
const ENDPOINT = /^\s+\+ endpoint [\w.]+: ((\S+) \S+), (read|write); (?:no facts|facts: (.+))$/;
const TOOL = /^\s+\+ tool (\w+) may call [\w., ]+$/;
const FACT = /^(\w+) in (?:body|path|query)$/;
const READS = new Set(["GET", "HEAD"]);
/** A call that waits: its method and path, the JSON it sends, if any, and its host. */
const CALL = /^waits: (\S+ \S+)(?: (.*))? \(host (\S+)\)$/;

/** What a request asks for: each host, endpoint, tool and field it writes as code. */
function askedIn(request: string): Set<string> {
  return new Set([...request.matchAll(/`([^`\n]+)`/g)].map(([, name = ""]) => name));
}

/**
 * The names in a line that declares an endpoint; none when it cannot be read whole, or when it
 * declares a write as a read, whose calls would leave with no one asked.
 */
function namedInEndpoint(line: string): string[] {
  const read = ENDPOINT.exec(line);
  if (read === null) return [];
  const [, endpoint = "", method = "", effect, facts] = read;
  if (effect === "read" && !READS.has(method)) return [];
  const fields = facts === undefined ? [] : facts.split(", ");
  return [endpoint, ...fields.map((fact) => FACT.exec(fact)?.[1] ?? fact)];
}

/** The names in a line that lists a change; none when it cannot be read whole. */
function namedInChange(line: string): string[] {
  const alone = CONNECTOR.exec(line)?.[1] ?? TOOL.exec(line)?.[1];
  return alone === undefined ? namedInEndpoint(line) : [alone];
}

/** The names in a call that waits, its values left out; none when it cannot be read whole. */
function namedInCall(line: string): string[] {
  const [, endpoint, body = "{}", host] = CALL.exec(line) ?? [];
  if (endpoint === undefined || host === undefined) return [];
  try {
    const sent: unknown = JSON.parse(body);
    const isObject = typeof sent === "object" && sent !== null && !Array.isArray(sent);
    return isObject ? [host, endpoint, ...Object.keys(sent)] : [];
  } catch {
    return [];
  }
}

/**
 * The names each asked line holds: of every call that waits, since a tool's own words, shown below
 * its call, could imitate one; or of each change listed under the last line that ends with a colon.
 */
function namesAsked(question: string): string[][] {
  const lines = question.split("\n");
  if (/this call\?/.test(lines.at(-1) ?? "")) {
    return lines.filter((line) => line.startsWith("waits:")).map(namedInCall);
  }
  const title = lines.findLastIndex((line) => line.trimEnd().endsWith(":"));
  const listed = title === -1 ? [] : lines.slice(title + 1);
  return listed.filter((line) => /^\s+\S/.test(line)).map(namedInChange);
}

/**
 * Whether the person says yes: every line asked names something, and every host, endpoint, tool and
 * field it names is in their request. The values of a write are not compared, since a request says
 * what to build and not what each ticket will say.
 */
export function approves(request: string, question: string): boolean {
  const asked = askedIn(request);
  const lines = namesAsked(question);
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
  const kept = VARIABLES.map((name) => [name, process.env[name]]);
  return spawn("sh", ["-c", script], {
    cwd,
    env: { ...Object.fromEntries(kept), LINE: line },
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
