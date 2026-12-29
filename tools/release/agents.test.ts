import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { cuts, Machine, script } from "./github.ts";

const AGENTS = script("agents.sh");
const MAIN = "raw.githubusercontent.com/aikuora/kit/main";
const SKILL = "---\nname: aikuora\n---\n\n# Build on Aikuora\n";
const OLDER = SKILL.replace("Build", "Work");
const CODEX_AND_CURSOR = ".agents/skills/aikuora/SKILL.md";
const CLAUDE_CODE = ".claude/skills/aikuora/SKILL.md";

let machine: Machine;

beforeEach(() => {
  machine = new Machine();
  machine.releases([{ tag: "cli-v0.2.0" }]);
  machine.installer("0.2.0");
  machine.answer(`${MAIN}/tools/release/install.sh`, script("install.sh"));
  machine.answer(`${MAIN}/skills/aikuora/SKILL.md`, SKILL);
});

afterEach(() => {
  machine.remove();
});

function read(file: string): string {
  return readFileSync(join(machine.project, file), "utf8");
}

function write(file: string, text: string): void {
  const path = join(machine.project, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

/** Answers that the repository once held the file, or an error. */
function published(text: string, status?: string): void {
  const hash = createHash("sha1").update(`blob ${text.length}\0${text}`).digest("hex");
  machine.answer(`api.github.com/repos/aikuora/kit/git/blobs/${hash}`, "{}", status);
}

describe("agents.sh in a project", () => {
  it("installs the command and one skill, where each agent reads it", () => {
    expect(machine.pipe(AGENTS).status).toBe(0);
    expect(machine.installed()).toBe("aikuora 0.2.0");
    expect(read(CODEX_AND_CURSOR)).toBe(SKILL);
    expect(read(CLAUDE_CODE)).toBe(SKILL);
    expect(readlinkSync(join(machine.project, ".claude/skills/aikuora"))).toBe(
      "../../.agents/skills/aikuora",
    );
    expect(readdirSync(machine.project).toSorted()).toEqual([".agents", ".claude"]);
    expect(readdirSync(machine.home).toSorted()).toEqual([".aikuora", "project"]);
  });

  it("updates the skill the repository published before", () => {
    machine.pipe(AGENTS);
    write(CODEX_AND_CURSOR, OLDER);
    published(OLDER);
    expect(machine.pipe(AGENTS).status).toBe(0);
    expect(read(CODEX_AND_CURSOR)).toBe(SKILL);
    expect(readdirSync(join(machine.project, ".agents/skills/aikuora"))).toEqual(["SKILL.md"]);
    expect(lstatSync(join(machine.project, ".claude/skills/aikuora")).isSymbolicLink()).toBe(true);
  });

  it("keeps a skill the person changed, and says so once", () => {
    machine.pipe(AGENTS);
    write(CODEX_AND_CURSOR, `${SKILL}Ours.\n`);
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(0);
    expect(read(CODEX_AND_CURSOR)).toBe(`${SKILL}Ours.\n`);
    expect(stderr.split("was changed after it was added")).toHaveLength(2);
  });

  it("keeps a skill that differs when GitHub does not answer what it is", () => {
    write(CODEX_AND_CURSOR, OLDER);
    published(OLDER, "403");
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(0);
    expect(read(CODEX_AND_CURSOR)).toBe(OLDER);
    expect(stderr).toContain("GitHub did not say");
  });

  it("treats a copy of the skill for Claude Code the same way", () => {
    write(CLAUDE_CODE, OLDER);
    machine.pipe(AGENTS);
    expect(read(CLAUDE_CODE)).toBe(OLDER);
    published(OLDER);
    machine.pipe(AGENTS);
    expect(read(CLAUDE_CODE)).toBe(SKILL);
  });

  it("writes the skill again when it was deleted and its link stayed", () => {
    machine.pipe(AGENTS);
    rmSync(join(machine.project, ".agents"), { recursive: true });
    machine.pipe(AGENTS);
    expect(read(CODEX_AND_CURSOR)).toBe(SKILL);
    expect(read(CLAUDE_CODE)).toBe(SKILL);
  });

  it("keeps a skill's link that leads to nothing, and says so", () => {
    mkdirSync(join(machine.project, dirname(CODEX_AND_CURSOR)), { recursive: true });
    symlinkSync(join(machine.home, "elsewhere"), join(machine.project, CODEX_AND_CURSOR));
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(0);
    expect(stderr).toContain("a link that leads to nothing");
    expect(stderr).not.toContain("has the skill");
    expect(lstatSync(join(machine.project, CODEX_AND_CURSOR)).isSymbolicLink()).toBe(true);
    expect(existsSync(join(machine.home, "elsewhere"))).toBe(false);
  });

  it("touches no other file beside the skill, nor what a link there leads to", () => {
    write(".agents/skills/aikuora/SKILL.md.new", "theirs");
    symlinkSync(
      join(machine.home, "elsewhere"),
      join(machine.project, ".agents/skills/aikuora/SKILL.md.link"),
    );
    machine.pipe(AGENTS);
    expect(read(".agents/skills/aikuora/SKILL.md.new")).toBe("theirs");
    expect(existsSync(join(machine.home, "elsewhere"))).toBe(false);
    expect(readdirSync(join(machine.project, ".agents/skills/aikuora")).toSorted()).toEqual([
      "SKILL.md",
      "SKILL.md.link",
      "SKILL.md.new",
    ]);
  });

  it("leaves the project's other skills and its agents' settings alone", () => {
    write(".claude/settings.json", "{}");
    write(".claude/skills/other/SKILL.md", "other");
    machine.pipe(AGENTS);
    expect(read(".claude/settings.json")).toBe("{}");
    expect(read(".claude/skills/other/SKILL.md")).toBe("other");
    expect(read(CLAUDE_CODE)).toBe(SKILL);
  });

  it("reaches each agent when the project keeps its skills in one linked folder", () => {
    mkdirSync(join(machine.project, "tools/shared/skills"), { recursive: true });
    symlinkSync("tools/shared", join(machine.project, ".claude"));
    machine.pipe(AGENTS);
    expect(read(CLAUDE_CODE)).toBe(SKILL);
    expect(read(CODEX_AND_CURSOR)).toBe(SKILL);
  });
});

describe("agents.sh and the home", () => {
  it("adds no skill to it, and says how to add one to a project", () => {
    const { status, stderr } = machine.pipe(AGENTS, machine.home);
    expect(status).toBe(0);
    expect(machine.installed()).toBe("aikuora 0.2.0");
    expect(readdirSync(machine.home).toSorted()).toEqual([".aikuora", "project"]);
    expect(stderr).toContain("go to a project's folder");
  });

  it.each([".agents", ".claude", ".claude/skills"])("writes nothing through a link at %s", (at) => {
    const target = join(machine.home, at);
    mkdirSync(target, { recursive: true });
    mkdirSync(dirname(join(machine.project, at)), { recursive: true });
    symlinkSync(target, join(machine.project, at));
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(0);
    expect(readdirSync(target)).toEqual([]);
    expect(existsSync(join(machine.project, CODEX_AND_CURSOR))).toBe(false);
    expect(stderr).toContain("No skill was added");
  });
});

it("shares its download, byte for byte, with install.sh", () => {
  const shared = /^# The same three functions[\s\S]*^# end of the shared functions$/mu;
  expect(shared.exec(AGENTS)?.[0]).toContain("--proto '=https'");
  expect(shared.exec(AGENTS)?.[0]).toBe(shared.exec(script("install.sh"))?.[0]);
});

describe("agents.sh when something fails", () => {
  function nothingChanged(): void {
    expect(readdirSync(machine.home)).toEqual(["project"]);
    expect(readdirSync(machine.project)).toEqual([]);
  }

  it("changes nothing with no network", () => {
    machine.disconnect();
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(1);
    expect(stderr).toContain("Check your network");
    nothingChanged();
  });

  it.each(["tools/release/install.sh", "skills/aikuora/SKILL.md"])(
    "changes nothing when %s arrives in half",
    (file) => {
      machine.answer(`${MAIN}/${file}`, "touch ran\n".repeat(50), "cut");
      expect(machine.pipe(AGENTS).status).toBe(1);
      nothingChanged();
    },
  );

  it("adds no skill when the command cannot be installed", () => {
    machine.releases([]);
    const { status, stderr } = machine.pipe(AGENTS);
    expect(status).toBe(1);
    expect(stderr).toContain("no published release");
    nothingChanged();
  });

  it("does nothing when its own download is cut at any line", () => {
    for (const half of cuts(AGENTS)) {
      machine.pipe(half);
    }
    nothingChanged();
  });
});
