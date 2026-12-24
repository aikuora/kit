// What the tests of a package's pages share, `@aikuora/client`'s too: the examples a page holds, the
// words it writes as code, the messages it quotes and what a package exports, read from the text
// alone, and the type check of the examples as the files they say they are.

import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/**
 * A complete file a page shows: its path, from the comment on its first line, or from beside its
 * language where the format has no comments; and its text.
 */
export interface Example {
  readonly path: string;
  readonly text: string;
}

/** The languages whose blocks are files, which the tests check; any other block only shows text. */
const CODE = new Set(["ts", "tsx", "js", "jsx", "json", "html"]);
const FENCE = /^```(\S*)(?: (\S+))?\n([\s\S]*?)^```$/gm;
const PATH = /^\/\/ (\S+\.[a-z]+)\n/;
const INLINE = /`([^`\n]+)`/g;
const WORD = /^[A-Za-z_$][\w$]*$/;
const DOTTED = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+$/;
/** Where a quoted message holds a name or a number of the reader's own. */
const BLANK = "…";

/** The files `page` shows, in order; it fails on a block of code that does not say its path. */
export function examplesOf(page: string): Example[] {
  const blocks = [...page.matchAll(FENCE)].filter(([, language = ""]) => CODE.has(language));
  return blocks.map(([, language = "", beside, text = ""]) => {
    const path = beside ?? PATH.exec(text)?.[1];
    if (path === undefined) {
      throw new Error(`a block of ${language} does not say its path: ${text.slice(0, 60)}`);
    }
    return { path, text };
  });
}

/** What `page` writes as code within its sentences and tables. */
function inlineOf(page: string): string[] {
  return [...page.replace(FENCE, "").matchAll(INLINE)].map(([, text = ""]) => text);
}

/** Each single word `page` writes as code, such as a name the package exports. */
export function wordsOf(page: string): string[] {
  return [...new Set(inlineOf(page).filter((text) => WORD.test(text)))];
}

/** Each name with dots `page` writes as code: a method, a host or a file. */
export function dottedOf(page: string): string[] {
  return [...new Set(inlineOf(page).filter((text) => DOTTED.test(text)))];
}

/** Each message in the first column of `page`'s table of errors, by the parts that never change. */
export function messagesOf(page: string): string[][] {
  const [, failures = ""] = page.split("\n## When something fails\n");
  const [section = ""] = failures.split("\n## ");
  const cells = section.split("\n").filter((line) => line.startsWith("| `"));
  return cells.flatMap((line) =>
    inlineOf(line.split(" | ")[0] ?? "").map((text) =>
      text.split(BLANK).filter((part) => part.trim() !== ""),
    ),
  );
}

/** The names a package's entry file exports, its types included. */
export function exportsOf(entry: string): string[] {
  const text = readFileSync(entry, "utf8");
  const lists = [...text.matchAll(/^export (?:type )?\{([^}]*)\}/gm)].flatMap(([, names = ""]) =>
    names.split(",").map((name) => name.trim().split(" as ").at(-1) ?? ""),
  );
  const declared = text.matchAll(
    /^export (?:async )?(?:const|function|class|interface|type) ([\w$]+)/gm,
  );
  return [...lists, ...[...declared].map(([, name = ""]) => name)].filter((name) => name !== "");
}

/** The text of every source file under `folder`, the generated ones included. */
export function sourcesOf(folder: string): string {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts"))
    .map((file) => readFileSync(join(folder, file), "utf8"))
    .join("\n");
}

/** Whether `word` is in `text` on its own, not as part of a longer word. */
export function holdsWord(text: string, word: string): boolean {
  const escaped = word.replaceAll("$", "\\$");
  return new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(text);
}

/** A new folder outside the repository that holds `files`; the test that asks for it removes it. */
export function folderWith(files: readonly Example[]): string {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "aikuora-guide-")));
  for (const { path, text } of files) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  return folder;
}

/** What `tsc` says of the project in `folder`: nothing when it type-checks. */
export function typeErrors(folder: string): string {
  const tsc = join(import.meta.dirname, "..", "node_modules", ".bin", "tsc");
  const checked = spawnSync(tsc, ["--noEmit", "-p", folder], { cwd: folder, encoding: "utf8" });
  if (checked.error !== undefined) {
    throw checked.error;
  }
  return checked.status === 0 ? "" : checked.stdout + checked.stderr;
}

/** Packing takes over the default 5 seconds on a machine that runs every check at once. */
export const PACKED_WITHIN = 60_000;

/** The files npm would receive of the package in `folder`. */
export function shipped(folder: string): string[] {
  const packed = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: folder,
    encoding: "utf8",
  });
  const [{ files }]: [{ files: { path: string }[] }] = JSON.parse(packed.stdout);
  return files.map(({ path }) => path);
}
