// The agent's run: a container of its own with an empty folder, the skill, this commit's packages in a
// registry beside it, and nothing else of this repository. Its network has no way out but the registry,
// which lets it reach npm and its model's provider. Files go in and out by copying them, so it works
// wherever Docker runs.

import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  createWriteStream,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

import { command } from "./command.ts";
import type { Model } from "./model.ts";
import { pack } from "./packages.ts";

const REGISTRY_IMAGE = "node:26.15.0-slim";
const PORT = 4873;
/** The registry as the agent's container reaches it, which a lockfile it writes names. */
export const REGISTRY = `http://registry:${PORT}/`;
const READY_MS = 30_000;
/** Where the agent works, and where the standard says agents look for a project's skills. */
const WORK = "work";
const SKILLS = ".agents/skills";
const NPMRC = "evaluation/npmrc";
const COMMAND = "usr/local/bin/aikuora";
/** How an agent's program exits to say that its model's provider failed it. */
const BROKEN = 3;

/** How an agent's run ended: by itself, stopped at its time limit, with an error of its own, or broken
 * by its model's provider, which says nothing of the agent. */
export type Result = "ended" | "stopped" | "failed" | "broken";

export interface Run {
  readonly result: Result;
  readonly seconds: number;
  /** What the agent said it cost, in US dollars; null when it did not say. */
  readonly cost_usd: number | null;
}

export interface Task {
  /** The checkout whose packages and skill the agent gets. */
  readonly root: string;
  /** The agent: a folder with a `Dockerfile`. */
  readonly agent: string;
  readonly model: Model | undefined;
  /** The `aikuora` it gets, built for Linux; without it, it has none. */
  readonly aikuora: string | undefined;
  /** Whether it gets the skill. */
  readonly skill: boolean;
  readonly request: string;
  readonly minutes: number;
  /** Where its folder, `project`, and all it printed, `agent.log`, are left. */
  readonly out: string;
}

const docker = (...args: string[]) => command("docker", args);

/** What an agent says it cost: the last line it prints, `{"cost_usd": 1.48}`. */
export function costOf(printed: string): number | null {
  const last = printed.trimEnd().split("\n").at(-1) ?? "";
  try {
    const said: unknown = JSON.parse(last);
    const cost = typeof said === "object" && said !== null && "cost_usd" in said && said.cost_usd;
    return typeof cost === "number" ? cost : null;
  } catch {
    return null;
  }
}

/** Starts the registry's container on `network`, and waits until it answers. */
function startRegistry(
  network: string,
  { folder, name, model }: { folder: string; name: string; model: Model | undefined },
): void {
  const program = ["node", "/registry/registry.ts", "/registry/packages", String(PORT)];
  // Without a value Docker takes this process's own, so the key is in no command line.
  const key = model === undefined ? [] : ["--env", model.key];
  const said = model === undefined ? [] : [JSON.stringify(model)];
  docker("create", "--name", name, ...key, REGISTRY_IMAGE, ...program, ...said);
  docker("network", "connect", "--alias", "registry", network, name);
  docker("cp", folder, `${name}:/registry`);
  docker("start", name);
  const asking = `for (;;) try { await fetch("http://127.0.0.1:${PORT}"); break; } catch {}`;
  command("docker", ["exec", name, "node", "--input-type=module", "-e", asking], {
    timeout: READY_MS,
  });
}

/** What the agent's container has besides its image, as a folder to copy over `/`. */
function stage(folder: string, { root, skill, aikuora }: Task): string {
  const staged = join(folder, "container");
  mkdirSync(join(staged, WORK), { recursive: true });
  mkdirSync(join(staged, "evaluation"));
  if (skill) cpSync(join(root, "skills"), join(staged, WORK, SKILLS), { recursive: true });
  if (aikuora !== undefined) cpSync(aikuora, join(staged, COMMAND));
  writeFileSync(join(staged, NPMRC), `@aikuora:registry=${REGISTRY}\n`);
  // Copied as root's, and an agent's image may run as someone else.
  chmodSync(join(staged, WORK), 0o777);
  return staged;
}

/** Runs the agent in the container `name` until it ends or its time does. */
async function follow(name: string, { request, minutes, out }: Task): Promise<Run> {
  const log = createWriteStream(join(out, "agent.log"));
  const started = performance.now();
  const child = spawn("docker", ["start", "--attach", "--interactive", name]);
  let printed = "";
  child.stdout.on("data", (chunk: Buffer) => {
    printed += chunk.toString();
    log.write(chunk);
  });
  child.stderr.on("data", (chunk: Buffer) => log.write(chunk));
  // An agent that ends without reading its request closes the pipe first, which is no error here.
  child.stdin.on("error", () => undefined);
  child.stdin.end(request);
  const ended = new Promise<number | null>((done, fail) => {
    child.on("error", fail);
    child.on("close", done);
  });
  const timer = new AbortController();
  const late = wait(minutes * 60_000, "late" as const, { signal: timer.signal, ref: false });
  const first = await Promise.race([ended, late.catch(() => "late" as const)]);
  if (first === "late") {
    // It fails when the agent ended at that very moment, which changes nothing.
    spawnSync("docker", ["kill", name]);
    await ended;
  }
  timer.abort();
  log.end();
  const seconds = Math.round((performance.now() - started) / 100) / 10;
  return { result: resultOf(first), seconds, cost_usd: costOf(printed) };
}

/** What the way an agent's program ended says. */
function resultOf(exit: number | null | "late"): Result {
  if (exit === "late") return "stopped";
  if (exit === BROKEN) return "broken";
  return exit === 0 ? "ended" : "failed";
}

/** The settings of the agent's container: its folder, its packages and its only way out. */
const SETTINGS = [
  `--workdir=/${WORK}`,
  `--env=npm_config_userconfig=/${NPMRC}`,
  `--env=HTTPS_PROXY=${REGISTRY}`,
  "--env=NO_PROXY=registry",
];

/** Runs the agent on the request, and leaves nothing of it in Docker. */
export async function evaluate(task: Task): Promise<Run> {
  const name = `aikuora-evaluation-${process.pid}`;
  const registry = `${name}-registry`;
  const folder = mkdtempSync(join(tmpdir(), "aikuora-evaluation-"));
  const undo: (() => void)[] = [() => rmSync(folder, { recursive: true })];
  const clean = () => {
    for (const step of undo.splice(0).toReversed()) step();
  };
  const interrupted = () => {
    clean();
    process.exit(1);
  };
  process.once("SIGINT", interrupted).once("SIGTERM", interrupted);
  try {
    const served = join(folder, "registry");
    mkdirSync(join(served, "packages"), { recursive: true });
    for (const file of ["registry.ts", "model.ts"]) {
      cpSync(join(import.meta.dirname, file), join(served, file));
    }
    pack(task.root, join(served, "packages"));
    docker("build", "--quiet", "--tag", name, task.agent);
    undo.push(() => docker("image", "rm", "--force", name));
    docker("network", "create", "--internal", name);
    undo.push(() => docker("network", "rm", name));
    undo.push(() => docker("rm", "--force", registry));
    startRegistry(name, { folder: served, name: registry, model: task.model });
    undo.push(() => docker("rm", "--force", name));
    docker("create", "--interactive", "--name", name, "--network", name, ...SETTINGS, name);
    docker("cp", `${stage(folder, task)}/.`, `${name}:/`);
    const run = await follow(name, task);
    docker("cp", `${name}:/${WORK}`, join(task.out, "project"));
    return run;
  } finally {
    clean();
    process.off("SIGINT", interrupted).off("SIGTERM", interrupted);
  }
}
