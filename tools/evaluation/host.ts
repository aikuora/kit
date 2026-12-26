// What a run of a project on this machine needs: a folder outside this repository, this commit's
// packages, the `aikuora` under test, and what the stand-in system received.

import { spawn } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

import { command } from "./command.ts";
import { pack } from "./packages.ts";
import { Session, variables } from "./terminal.ts";

const root = join(import.meta.dirname, "../..");
const READY_MS = 20_000;

/** A call the stand-in system received. */
export interface Received {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

/** A port nothing listens at now. */
async function freePort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");
  await new Promise((ready) => server.once("listening", ready));
  const { port } = server.address() as AddressInfo;
  await new Promise((closed) => server.close(closed));
  return port;
}

/** Serves this commit's packages on this machine; the address, and what stops it. */
async function serve(folder: string): Promise<{ address: string; stop: () => void }> {
  mkdirSync(folder);
  pack(root, folder);
  const port = await freePort();
  const registry = join(import.meta.dirname, "registry.ts");
  const child = spawn("node", [registry, folder, String(port)], { stdio: "inherit" });
  const address = `http://127.0.0.1:${port}/`;
  const late = performance.now() + READY_MS;
  while (!(await fetch(address).then(Boolean, () => false))) {
    if (performance.now() > late) throw new Error("the registry of this commit's packages is down");
    await new Promise((done) => setTimeout(done, 100));
  }
  return { address, stop: () => child.kill() };
}

/** A person's own folder on this machine, with the command and the packages of this commit. */
export class Desk {
  /** Where the project goes. */
  readonly folder: string;
  /** The address of this commit's packages. */
  readonly registry: string;
  readonly #home: string;
  readonly #more: Record<string, string>;
  readonly #stop: () => void;
  readonly #sessions: Session[] = [];

  private constructor(home: string, registry: { address: string; stop: () => void }) {
    this.#home = home;
    this.folder = join(home, "project");
    this.registry = registry.address;
    this.#stop = registry.stop;
    this.#more = {
      PATH: `${join(home, "bin")}:${process.env["PATH"] ?? ""}`,
      npm_config_userconfig: join(home, "npmrc"),
    };
  }

  /** In the home folder, as a developer's is: Docker in a virtual machine shares it. */
  static async open(aikuora: string): Promise<Desk> {
    const home = realpathSync(mkdtempSync(join(homedir(), ".aikuora-evaluation-")));
    for (const folder of ["bin", "project"]) mkdirSync(join(home, folder));
    symlinkSync(realpathSync(aikuora), join(home, "bin/aikuora"));
    // Where Node and pnpm come from proto, they run only below a folder that says which ones.
    copyFileSync(join(root, ".prototools"), join(home, ".prototools"));
    const registry = await serve(join(home, "packages"));
    writeFileSync(join(home, "npmrc"), `@aikuora:registry=${registry.address}\n`);
    return new Desk(home, registry);
  }

  /** Runs one line of a shell in `cwd`; the folder it ends in, and what it printed. */
  shell(line: string, cwd: string): { cwd: string; printed: string } {
    const env = variables(this.#more);
    const printed = command("sh", ["-ec", `${line}\npwd -P`], { cwd, env })
      .trimEnd()
      .split("\n");
    return { cwd: printed.pop() ?? cwd, printed: printed.join("\n") };
  }

  /** Runs `line` in a terminal of its own, to type to it. */
  terminal(line: string, cwd: string): Session {
    const session = new Session(line, cwd, this.#more);
    this.#sessions.push(session);
    return session;
  }

  /** Every call the stand-in system of the project in `cwd` received. */
  async received(cwd: string): Promise<Received[]> {
    const file = join(cwd, "aikuora/.aikuora/dev");
    const listed: { Name: string; ConfigFiles: string }[] = JSON.parse(
      command("docker", ["compose", "ls", "--all", "--format", "json"]),
    );
    const engine = listed.find(({ ConfigFiles }) => ConfigFiles.startsWith(file));
    if (engine === undefined) throw new Error(`Docker runs no engine of ${cwd}`);
    const port = command("docker", ["port", `${engine.Name}-standin-1`, "8081"]).trim();
    const answer = await fetch(`http://${port}/received`);
    return (await answer.json()) as Received[];
  }

  /** Leaves nothing of it: what still runs, the engine of the project in `cwd` when it was made, its
   * packages and its folder. */
  async close(cwd: string): Promise<void> {
    try {
      // A run holds its project, so its engine goes only after it.
      await Promise.all(this.#sessions.map((session) => session.stop()));
      if (existsSync(join(cwd, "aikuora"))) this.shell("aikuora dev --reset", cwd);
    } finally {
      this.#stop();
      rmSync(this.#home, { recursive: true, force: true });
    }
  }
}

/** The text of a file of this repository. */
export function own(path: string): string {
  return readFileSync(join(root, path), "utf8");
}
