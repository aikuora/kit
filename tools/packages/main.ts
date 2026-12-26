// `node tools/packages/main.ts <check> <root>`: judges the repository rooted at `<root>` (for
// `pack`, the folder of one package) and prints one line per violation. Exit 0 when there is none,
// 1 when there are violations, 2 when the check cannot run.
import { resolve } from "node:path";

import * as brand from "./brand.ts";
import * as colors from "./colors.ts";
import * as drawing from "./drawing.ts";
import * as licenses from "./licenses.ts";
import * as pack from "./pack.ts";
import * as skill from "./skill.ts";
import { CheckError, formatViolation, type Violation } from "./violation.ts";

const CHECKS: Record<string, (root: string) => Violation[]> = {
  [brand.RULE]: brand.run,
  [colors.RULE]: colors.run,
  [drawing.RULE]: drawing.run,
  [licenses.RULE]: licenses.run,
  [pack.RULE]: pack.run,
  [skill.RULE]: skill.run,
};

const USAGE = `usage: node tools/packages/main.ts <${Object.keys(CHECKS).join("|")}> <root>`;

function main(args: readonly string[]): number {
  const [check = "", root, ...rest] = args;
  const judge = CHECKS[check];
  if (judge === undefined || root === undefined || rest.length > 0) {
    process.stderr.write(`${USAGE}\n`);
    return 2;
  }
  try {
    const violations = judge(resolve(root));
    for (const violation of violations) {
      process.stdout.write(`${formatViolation(violation)}\n`);
    }
    return violations.length === 0 ? 0 : 1;
  } catch (error) {
    if (error instanceof CheckError) {
      process.stderr.write(`${check}: ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

process.exitCode = main(process.argv.slice(2));
