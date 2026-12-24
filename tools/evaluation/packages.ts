// This commit's own SDKs, packed as npm would receive them.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { command } from "./command.ts";

const SDKS = ["sdk", "client"];

/** A packed package, as `registry.ts` serves it. */
export interface Packed {
  readonly name: string;
  readonly version: string;
  readonly filename: string;
  readonly integrity: string;
  /** Its `package.json`. */
  readonly manifest: Record<string, unknown>;
}

/** Builds and packs both SDKs of the checkout at `root` into `folder`. */
export function pack(root: string, folder: string): void {
  for (const sdk of SDKS) {
    const source = join(root, "sdks/typescript", sdk);
    command("pnpm", ["--silent", "run", "build"], { cwd: source });
    const listing = command(
      "npm",
      ["pack", "--json", "--ignore-scripts", "--pack-destination", folder],
      { cwd: source },
    );
    const [packed]: Omit<Packed, "manifest">[] = JSON.parse(listing);
    if (packed === undefined) throw new Error(`npm packed nothing in ${source}`);
    const { name, version, filename, integrity } = packed;
    const manifest: Record<string, unknown> = JSON.parse(
      readFileSync(join(source, "package.json"), "utf8"),
    );
    const served: Packed = { name, version, filename, integrity, manifest };
    writeFileSync(join(folder, `${sdk}.json`), JSON.stringify(served));
  }
}
