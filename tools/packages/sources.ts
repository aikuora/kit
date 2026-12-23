import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { CheckError } from "./violation.ts";

/** A test is a `*.test.*` file, or any file in a `tests` folder. */
export function isTest(path: string): boolean {
  return /\.test\.[cm]?[jt]sx?$/.test(path) || path.split("/").includes("tests");
}

/**
 * Every file git tracks or would track in the repository at `root` and that exists on disk, relative
 * to it, sorted.
 */
export function repoFiles(root: string): string[] {
  const listed = spawnSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  );
  if (listed.status !== 0) {
    throw new CheckError(`git cannot list the files of ${root}: ${listed.stderr.trim()}`);
  }
  return listed.stdout
    .split("\0")
    .filter((path) => path !== "" && existsSync(join(root, path)))
    .sort();
}

export function readRepoFile(root: string, path: string): string {
  try {
    return readFileSync(join(root, path), "utf8");
  } catch (error) {
    throw new CheckError(`cannot read ${path}: ${String(error)}`);
  }
}
