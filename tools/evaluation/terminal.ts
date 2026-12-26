// A command in a terminal of its own, typed to by a pipe, as the person who runs it would.

import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { stripVTControlCharacters } from "node:util";

/**
 * All a command gets of this machine's variables: none that could hold a key of the evaluation's, and
 * no mark of a coding agent's, so `aikuora dev` takes its answers as a person's.
 */
const VARIABLES = [
  "PATH",
  "HOME",
  "USER",
  "LANG",
  "TERM",
  "TMPDIR",
  "DOCKER_HOST",
  "DOCKER_CONTEXT",
  "AIKUORA_DEV_ENGINE_IMAGES",
];
const POLL_MS = 100;
const CTRL_C = "\u0003";
/** `aikuora dev` stops its engine before it ends. */
const STOPPED_WITHIN_MS = 60_000;

export type Variables = Readonly<Record<string, string>>;

/** The variables a command of the person's gets, with `more` over them. */
export function variables(more: Variables = {}): NodeJS.ProcessEnv {
  const kept = VARIABLES.map((name) => [name, process.env[name]]);
  return { ...Object.fromEntries(kept), ...more };
}

/** What a terminal shows of `text`, without what moves its cursor. */
export function shown(text: string): string {
  return stripVTControlCharacters(text).replaceAll("\r", "");
}

/** Starts `line`, a shell's line, in a pseudo-terminal that `script` makes, typed to by a pipe. */
export function inTerminal(line: string, cwd: string, more: Variables = {}): ChildProcess {
  // The script of macOS takes a program and its arguments; the one of Linux, a line. Either needs a
  // real pipe to read from, which `cat` gives it and Node does not; and `cat` waits for more to type
  // until the group ends with the command.
  const script =
    process.platform === "darwin"
      ? 'cat | { script -q /dev/null sh -c "$LINE"; kill 0; }'
      : 'cat | { script -qefc "$LINE" /dev/null; kill 0; }';
  return spawn("sh", ["-c", script], {
    cwd,
    env: { ...variables(more), LINE: line },
    detached: true,
    stdio: ["pipe", "pipe", "inherit"],
  });
}

/** A command that goes on while it is typed to and read, such as `aikuora dev`. */
export class Session {
  readonly #child: ChildProcess;
  readonly #ended: Promise<void>;
  #text = "";
  #read = 0;
  #over = false;

  constructor(line: string, cwd: string, more: Variables = {}) {
    this.#child = inTerminal(line, cwd, more);
    this.#child.stdin?.on("error", () => undefined);
    this.#child.stdout?.setEncoding("utf8").on("data", (text: string) => {
      this.#text += text;
    });
    this.#ended = new Promise((done) => {
      this.#child.on("close", () => {
        this.#over = true;
        done();
      });
    });
  }

  /** All it showed. */
  get text(): string {
    return shown(this.#text);
  }

  /** Waits until `words` are shown after the last ones waited for; what was shown up to them. */
  async until(words: string, withinMs: number): Promise<string> {
    const start = this.#read;
    const at = await this.#wait(() => this.text.indexOf(words, start), words, withinMs);
    this.#read = at + words.length;
    return this.text.slice(start, this.#read);
  }

  /** Waits until one of `words` is shown after the last ones waited for; it, and what came before. */
  async either<W extends string>(words: readonly W[], withinMs: number): Promise<[W, string]> {
    const start = this.#read;
    const first = () => {
      const found = words
        .map((word) => ({ word, at: this.text.indexOf(word, start) }))
        .filter(({ at }) => at !== -1);
      return found.toSorted((one, other) => one.at - other.at)[0];
    };
    const at = await this.#wait(() => first()?.at ?? -1, words.join(" or "), withinMs);
    const word = first()?.word ?? words[0];
    if (word === undefined) throw new Error("no words to wait for");
    this.#read = at + word.length;
    return [word, this.text.slice(start, this.#read)];
  }

  /** Waits until a whole line that `pattern` matches is shown, whenever that is; its first group. */
  async line(pattern: RegExp, withinMs: number): Promise<string> {
    const found = () => {
      const lines = this.text.split("\n").slice(0, -1);
      return lines.map((line) => pattern.exec(line)?.[1]).find((group) => group !== undefined);
    };
    await this.#wait(() => (found() === undefined ? -1 : 0), String(pattern), withinMs);
    return found() ?? "";
  }

  /** Waits until `find` answers a place in what was shown; that place. */
  async #wait(find: () => number, words: string, withinMs: number): Promise<number> {
    const late = performance.now() + withinMs;
    for (;;) {
      const at = find();
      if (at !== -1) return at;
      if (this.#over || performance.now() > late) {
        throw new Error(`never showed ${JSON.stringify(words)}, only:\n${this.text}`);
      }
      await new Promise((done) => setTimeout(done, POLL_MS));
    }
  }

  type(line: string): void {
    this.#child.stdin?.write(`${line}\n`);
  }

  /** Stops it as Ctrl-C does, and ends it when it does not. */
  async stop(): Promise<void> {
    if (this.#over) return;
    this.#child.stdin?.write(CTRL_C);
    const late = setTimeout(() => this.#kill(), STOPPED_WITHIN_MS);
    await this.#ended;
    clearTimeout(late);
  }

  #kill(): void {
    try {
      process.kill(-(this.#child.pid ?? 0), "SIGKILL");
    } catch {
      // It ended first.
    }
  }
}
