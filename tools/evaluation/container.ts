// The agent's run: a container of its own with an empty folder, the skill, this commit's packages in a
// registry beside it, and nothing else of this repository. Files go in and out by copying them, so it
// works wherever Docker runs.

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
import { pack } from "./packages.ts";

const REGISTRY_IMAGE = "node:26.15.0-slim";
const PORT = 4873;
const READY_MS = 30_000;
/** Where the agent works, and where the standard says agents look for a project's skills. */
const WORK = "work";
const SKILLS = ".agents/skills";
const NPMRC = "evaluation/npmrc";

/** How an agent's run ended: by itself, stopped at its time limit, or with an error of its own. */
export type Result = "ended" | "stopped" | "failed";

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
function startRegistry(network: string, folder: string, name: string): void {
  const program = ["node", "/registry/registry.ts", "/registry/packages", String(PORT)];
  docker(
    "create",
    "--name",
    name,
    "--network",
    network,
    "--network-alias",
    "registry",
    REGISTRY_IMAGE,
    ...program,
  );
  docker("cp", folder, `${name}:/registry`);
  docker("start", name);
  const asking = `for (;;) try { await fetch("http://127.0.0.1:${PORT}"); break; } catch {}`;
  command("docker", ["exec", name, "node", "--input-type=module", "-e", asking], {
    timeout: READY_MS,
  });
}

/** What the agent's container has besides its image, as a folder to copy over `/`. */
function stage(folder: string, root: string): string {
  const staged = join(folder, "container");
  const skills = join(staged, WORK, SKILLS);
  mkdirSync(skills, { recursive: true });
  mkdirSync(join(staged, "evaluation"));
  cpSync(join(root, "skills"), skills, { recursive: true });
  writeFileSync(join(staged, NPMRC), `@aikuora:registry=http://registry:${PORT}/\n`);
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
  const result = first === "late" ? "stopped" : first === 0 ? "ended" : "failed";
  return { result, seconds, cost_usd: costOf(printed) };
}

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
    cpSync(join(import.meta.dirname, "registry.ts"), join(served, "registry.ts"));
    pack(task.root, join(served, "packages"));
    docker("build", "--quiet", "--tag", name, task.agent);
    undo.push(() => docker("image", "rm", "--force", name));
    docker("network", "create", name);
    undo.push(() => docker("network", "rm", name));
    undo.push(() => docker("rm", "--force", registry));
    startRegistry(name, served, registry);
    undo.push(() => docker("rm", "--force", name));
    const settings = ["--workdir", `/${WORK}`, "--env", `npm_config_userconfig=/${NPMRC}`];
    docker("create", "--interactive", "--name", name, "--network", name, ...settings, name);
    docker("cp", `${stage(folder, task.root)}/.`, `${name}:/`);
    const run = await follow(name, task);
    docker("cp", `${name}:/${WORK}`, join(task.out, "project"));
    return run;
  } finally {
    clean();
    process.off("SIGINT", interrupted).off("SIGTERM", interrupted);
  }
}
