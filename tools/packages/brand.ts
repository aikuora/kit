import { guardedFiles, guardedPaths } from "./guarded.ts";
import type { Violation } from "./violation.ts";

export const RULE = "brand";

const AIKUORA_THEME = /^packages\/ui\/src\/themes\/aikuora\//;
const ENGINE = /engine/i;

/** Only Aikuora's theme may name the engine: no other file under `src/`, in its path or its text. */
export function run(root: string): Violation[] {
  const named = guardedPaths(root)
    .filter((path) => !AIKUORA_THEME.test(path) && ENGINE.test(path))
    .map((path) => ({ path, line: 0, rule: RULE, message: "its path names the engine" }));
  const mentioning = guardedFiles(root)
    .filter(({ path }) => !AIKUORA_THEME.test(path))
    .flatMap(({ path, text }) => judgeText(path, text));
  return [...named, ...mentioning];
}

export function judgeText(path: string, text: string): Violation[] {
  return text.split("\n").flatMap((line, index) =>
    ENGINE.test(line)
      ? [
          {
            path,
            line: index + 1,
            rule: RULE,
            message: `names the engine: ${line.trim().slice(0, 80)}`,
          },
        ]
      : [],
  );
}
