// The build of a project in a folder, in memory, with `@aikuora/sdk` read from its sources.

import { fileURLToPath } from "node:url";

import { build } from "vite";
import type { InlineConfig, Rolldown } from "vite";

import { BUNDLE, config } from "../src/vite.ts";

const SDK = fileURLToPath(new URL("../src/", import.meta.url));

/** The module the build of the project in `folder` writes. */
export async function bundle(folder: string): Promise<string> {
  const base = config(folder);
  const inline: InlineConfig = {
    ...base,
    configFile: false,
    logLevel: "silent",
    resolve: {
      alias: [
        { find: /^@aikuora\/sdk\/runtime$/, replacement: `${SDK}runtime.ts` },
        { find: /^@aikuora\/sdk$/, replacement: `${SDK}index.ts` },
      ],
    },
    build: { ...base.build, write: false },
  };
  const outputs = [await build(inline)].flat() as Rolldown.RolldownOutput[];
  const chunk = outputs.flatMap((output) => output.output).find((each) => each.fileName === BUNDLE);
  return chunk?.type === "chunk" ? chunk.code : "";
}
