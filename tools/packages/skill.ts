import { basename, dirname } from "node:path";

import { readRepoFile, repoFiles } from "./sources.ts";
import { CheckError, type Violation } from "./violation.ts";

export const RULE = "skill";

const SKILLS = /^skills\//;
const SKILL = /^skills\/[^/]+\/SKILL\.md$/;

/** The fields the Agent Skills format gives a header, each with the longest text it takes. */
const FIELDS: Record<string, number> = {
  name: 64,
  description: 1024,
  license: Number.POSITIVE_INFINITY,
  compatibility: 500,
  metadata: Number.POSITIVE_INFINITY,
  "allowed-tools": Number.POSITIVE_INFINITY,
};
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The guide's pages, as `aikuora docs <page>` names them. */
const PAGES = ["start", "run", "application", "project", "agents", "app"];
const PAGE = /\baikuora docs ([\w-]+)/g;

const FENCE = /^\s*(?:```+|~~~+)\s*([\w-]*)/;
const SHELL = new Set(["sh", "bash", "shell", "console"]);

/** What only a project's own code writes: the pages hold it, and a copy here would grow old. */
const PROJECT_CODE =
  /["']@aikuora\/|\bzod\b|^\s*(import|export|const)\s|\b(connector|tool|agent|provider|model|project)\(/;

/** Coding agents by name: the skill serves each one that follows the format. */
const ONE_AGENT =
  /\b(claude|codex|cursor|copilot|gemini|windsurf|cline|aider|devin|opencode|goose|junie)\b/i;

/** What a line of the text may not hold. */
const REFUSED = [
  { pattern: PROJECT_CODE, message: "holds a project's code, which only the guide shows" },
  { pattern: ONE_AGENT, message: "names one agent, and the skill serves them all" },
];

/** A skill only points to the guide: judged by its format, its words and the pages it names. */
export function run(root: string): Violation[] {
  const files = repoFiles(root).filter((path) => SKILLS.test(path));
  if (!files.some((path) => SKILL.test(path))) {
    throw new CheckError("there is no skills/<name>/SKILL.md");
  }
  return files.flatMap((path) =>
    SKILL.test(path)
      ? judgeSkill(path, readRepoFile(root, path))
      : [{ path, line: 0, rule: RULE, message: "a skill here is its SKILL.md alone" }],
  );
}

export function judgeSkill(path: string, text: string): Violation[] {
  const at = (line: number, message: string): Violation => ({ path, line, rule: RULE, message });
  const lines = text.split("\n");
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end === -1) {
    return [at(1, "has no header between two lines of ---")];
  }
  const named = new Set([...text.matchAll(PAGE)].map(([, page = ""]) => page));
  return [
    ...judgeHeader(lines.slice(1, end), basename(dirname(path))).map((message) => at(1, message)),
    ...judgeFences(lines).map((line) => at(line, "a block of code that is not shell")),
    ...lines.flatMap((line, index) =>
      REFUSED.filter(({ pattern }) => pattern.test(line)).map(({ message }) =>
        at(index + 1, message),
      ),
    ),
    ...[...named]
      .filter((page) => !PAGES.includes(page))
      .map((page) => at(0, `names the page ${page}, which the guide does not have`)),
    ...PAGES.filter((page) => !named.has(page)).map((page) =>
      at(0, `never says when to read the page ${page}`),
    ),
  ];
}

function judgeHeader(lines: readonly string[], folder: string): string[] {
  const fields = new Map(
    lines
      .filter((line) => /^\S/.test(line))
      .map((line): [string, string] => {
        const [key = ""] = line.split(":");
        return [key, line.slice(key.length + 1).trim()];
      }),
  );
  const name = fields.get("name") ?? "";
  return [
    ...[...fields].flatMap(([key, value]) => {
      const longest = FIELDS[key];
      if (longest === undefined) return [`the format has no field ${key}`];
      return value.length > longest ? [`${key} is over ${longest} characters`] : [];
    }),
    ...(NAME.test(name) && name === folder ? [] : [`its name is not its folder's, ${folder}`]),
    ...((fields.get("description") ?? "") === "" ? ["has no description"] : []),
  ];
}

/** The lines that open a block in another language than shell. */
function judgeFences(lines: readonly string[]): number[] {
  const fences = lines.flatMap((line, index) => {
    const language = FENCE.exec(line)?.[1];
    return language === undefined ? [] : [{ line: index + 1, language }];
  });
  return fences
    .filter(({ language }, index) => index % 2 === 0 && !SHELL.has(language))
    .map(({ line }) => line);
}
