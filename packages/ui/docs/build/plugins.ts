import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { Plugin } from "vite";

import { readApi } from "./api.ts";
import { highlight } from "./highlight.ts";

const API_MODULE = "virtual:ui-api";

/** `virtual:ui-api`: the props of every export of `@aikuora/ui`, read from its types when Vite builds. */
export function apiPlugin(root: string): Plugin {
  return {
    name: "ui-api",
    resolveId: (id) => (id === API_MODULE ? `\0${API_MODULE}` : null),
    load(id) {
      if (id !== `\0${API_MODULE}`) {
        return null;
      }
      const api = readApi(resolve(root, "tsconfig.json"), resolve(root, "build/ui-types.ts"));
      return `export default ${JSON.stringify(api)};`;
    },
  };
}

const IMPORTS = /^import [^;]*;\n/gm;
const EXAMPLE = /^export (function (\w+)\([^)]*\)[^{]*\{\n[\s\S]*?\n\}\n)/gm;

/**
 * A module of examples, `examples.tsx`, exports one function per example. This gives each of them
 * its own source, with the module's imports above it, highlighted, as the `source` it carries.
 */
export function examplesPlugin(): Plugin {
  return {
    name: "ui-examples",
    enforce: "pre",
    async transform(code, id) {
      if (!id.endsWith("/examples.tsx")) {
        return null;
      }
      const raw = readFileSync(id, "utf8");
      const imports = (raw.match(IMPORTS) ?? []).join("");
      const assigned = await Promise.all(
        [...raw.matchAll(EXAMPLE)].map(async ([, source, name]) => {
          const html = await highlight(`${imports}\n${source}`.trimEnd(), "tsx");
          return `${name}.source = ${JSON.stringify(html)};`;
        }),
      );
      const exported = [...code.matchAll(/^export (?:function|const) (\w+)/gm)].length;
      if (exported !== assigned.length) {
        throw new Error(
          `${id}: each example is an exported function declaration, so it can show its source`,
        );
      }
      return `${code}\n${assigned.join("\n")}\n`;
    },
  };
}
