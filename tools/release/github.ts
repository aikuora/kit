import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STAND_IN = fileURLToPath(new URL("stand-in", import.meta.url));
const SYSTEM_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const RELEASES = "api.github.com/repos/aikuora/kit/releases";

/** What a script that a person pipes to `sh` left and said. */
export interface Outcome {
  status: number | null;
  stderr: string;
}

export interface Release {
  tag: string;
  draft?: boolean;
  prerelease?: boolean;
  notes?: string;
}

/** A machine of its own: a home, a project's folder in it, and what GitHub would answer. */
export class Machine {
  readonly root = mkdtempSync(join(tmpdir(), "release-test-"));
  readonly home = join(this.root, "home");
  readonly project = join(this.home, "project");
  readonly answers = join(this.root, "answers");

  constructor() {
    for (const folder of [this.project, this.answers]) {
      mkdirSync(folder, { recursive: true });
    }
  }

  /** Answers an address, written without its `https://`, with a text, a status or both. */
  answer(address: string, text: string, status?: string): void {
    const file = join(this.answers, address);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    if (status !== undefined) {
      writeFileSync(`${file}.status`, status);
    }
  }

  /** Answers a page of the repository's releases, as GitHub writes it, from the newest. */
  releases(releases: Release[], page = 1): void {
    const list = releases.map(({ tag, draft = false, prerelease = false, notes = "" }) => ({
      author: { login: "a-release-bot" },
      tag_name: tag,
      draft,
      prerelease,
      assets: [{ name: "aikuora-installer.sh" }],
      body: notes,
    }));
    this.answer(`${RELEASES}?per_page=100&page=${page}`, JSON.stringify(list, null, 2));
  }

  /** Answers with an installer that leaves a program printing the version it was made for. */
  installer(version: string): void {
    const program = `#!/bin/sh\necho aikuora ${version}`;
    this.answer(
      `github.com/aikuora/kit/releases/download/cli-v${version}/aikuora-installer.sh`,
      `mkdir -p "$HOME/.aikuora/bin"\nprintf '%s\\n' '${program}' > "$HOME/.aikuora/bin/aikuora"\n`,
    );
  }

  /** A folder with the system's programs of these names alone, to use as the PATH. */
  programs(names: string[]): string {
    const folder = join(this.root, "programs");
    mkdirSync(folder);
    for (const name of names) {
      const found = SYSTEM_PATH.split(":").map((place) => join(place, name));
      symlinkSync(
        found.find((file) => existsSync(file)) ?? `/${name}-is-missing`,
        join(folder, name),
      );
    }
    return folder;
  }

  /** The network is down: no address answers. */
  disconnect(): void {
    rmSync(this.answers, { recursive: true });
  }

  /** Runs a script as `curl … | sh` does, in a folder, with this home. */
  pipe(script: string, folder = this.project, path = SYSTEM_PATH): Outcome {
    return spawnSync("sh", [], {
      cwd: folder,
      input: script,
      encoding: "utf8",
      env: { HOME: this.home, PATH: `${STAND_IN}:${path}`, ANSWERS: this.answers },
    });
  }

  /** What the installed program prints as its version, or undefined with none installed. */
  installed(): string | undefined {
    const program = join(this.home, ".aikuora/bin/aikuora");
    if (!existsSync(program)) {
      return undefined;
    }
    chmodSync(program, 0o755);
    return spawnSync(program, [], { encoding: "utf8" }).stdout.trim();
  }

  remove(): void {
    rmSync(this.root, { recursive: true, force: true });
  }
}

export function script(name: "install.sh" | "agents.sh"): string {
  return readFileSync(new URL(name, import.meta.url), "utf8");
}

/** The script cut after each of its lines but the last, as a download that stops leaves it. */
export function cuts(text: string): string[] {
  const lines = text.trimEnd().split("\n");
  return lines.slice(0, -1).map((_, index) => lines.slice(0, index + 1).join("\n"));
}
