import { spawnSync } from "node:child_process";

import { readRepoFile } from "./sources.ts";
import { CheckError, type Violation } from "./violation.ts";

export const RULE = "pack";

/** Files npm adds to every package whatever `files` says, or that name the package itself. */
const BESIDES_BUILD = /^(package\.json|(README|LICENSE|LICENCE|CHANGELOG|NOTICE)(\.[a-z]+)?)$/i;

const MANIFEST = "package.json";

/** The paths an `exports` map (or any value inside one) points to. */
export function exportTargets(exported: unknown): string[] {
  if (typeof exported === "string") {
    return [exported.replace(/^\.\//, "")];
  }
  if (typeof exported === "object" && exported !== null) {
    return Object.values(exported).flatMap(exportTargets);
  }
  return [];
}

/**
 * What a package would ship, judged: only its built files (under `dist/`) and the files npm always
 * adds, with something built, and every file its `exports` point to among them.
 */
export function judgePack(files: readonly string[], exported: unknown): Violation[] {
  const violation = (message: string): Violation => ({
    path: MANIFEST,
    line: 0,
    rule: RULE,
    message,
  });
  const sources = files.filter((file) => !file.startsWith("dist/") && !BESIDES_BUILD.test(file));
  const missing = exportTargets(exported).filter((target) => !files.includes(target));
  return [
    ...sources.map((file) => violation(`${file} would ship, and it is not built output`)),
    ...(files.some((file) => file.startsWith("dist/"))
      ? []
      : [violation("nothing under dist/ would ship: the package is not built")]),
    ...missing.map((target) => violation(`exports names ${target}, which would not ship`)),
  ];
}

/** The files `npm pack --dry-run` lists for the package at `root`. */
function packedFiles(root: string): string[] {
  const packed = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: root,
    encoding: "utf8",
  });
  if (packed.status !== 0) {
    throw new CheckError(`npm cannot pack ${root}: ${packed.stderr.trim()}`);
  }
  const listing: unknown = JSON.parse(packed.stdout);
  const first: unknown = Array.isArray(listing) ? listing[0] : undefined;
  if (
    typeof first !== "object" ||
    first === null ||
    !("files" in first) ||
    !Array.isArray(first.files)
  ) {
    throw new CheckError(`npm printed no file list for ${root}`);
  }
  return first.files.map((file: { path: string }) => file.path);
}

/** The check for one package: `root` is its folder, not the repository's. */
export function run(root: string): Violation[] {
  const manifest: unknown = JSON.parse(readRepoFile(root, MANIFEST));
  const exported =
    typeof manifest === "object" && manifest !== null && "exports" in manifest
      ? manifest.exports
      : {};
  return judgePack(packedFiles(root), exported);
}
