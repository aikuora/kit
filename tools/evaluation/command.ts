import { spawnSync } from "node:child_process";
import type { SpawnSyncOptions } from "node:child_process";

/** Runs `program` to its end and answers what it printed; it fails when the program does. */
export function command(
  program: string,
  args: readonly string[],
  options: SpawnSyncOptions = {},
): string {
  const ran = spawnSync(program, args, { ...options, encoding: "utf8" });
  if (ran.error !== undefined) throw ran.error;
  if (ran.status !== 0) {
    throw new Error(`${program} ${args.join(" ")} failed:\n${ran.stderr || ran.stdout}`);
  }
  return ran.stdout;
}
