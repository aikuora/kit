// The package's entries and peers: a project's code, its runtime and its build, with the Vite and
// zod the project brings; an app's client is a package of its own, so nothing here needs React. And
// what npm receives: the build and the guide's pages.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

test("the package offers a project's code, its runtime and its build, with Vite and zod as peers", () => {
  const manifest: unknown = JSON.parse(
    readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"),
  );
  expect(manifest).toHaveProperty("exports", {
    ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    "./runtime": { types: "./dist/runtime.d.ts", default: "./dist/runtime.js" },
    "./vite": { types: "./dist/vite.d.ts", default: "./dist/vite.js" },
  });
  expect(manifest).toHaveProperty("peerDependencies", { vite: "^8.4.2", zod: "^4.6.7" });
  expect(manifest).not.toHaveProperty("peerDependenciesMeta");
});

test("the package ships its pages, and none of its sources", () => {
  const packed = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    encoding: "utf8",
  });
  const [{ files }]: [{ files: { path: string }[] }] = JSON.parse(packed.stdout);
  const paths = files.map(({ path }) => path);
  expect(paths).toEqual(expect.arrayContaining(["docs/agents.md", "docs/project.md"]));
  expect(paths.filter((path) => /^(src|test)\//.test(path))).toEqual([]);
});
