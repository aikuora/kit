import { describe, expect, it } from "vite-plus/test";

import { exportTargets, judgePack } from "./pack.ts";

const EXPORTS = {
  "./shell": { types: "./dist/shell/index.d.ts", default: "./dist/shell/index.js" },
  "./styles.css": "./dist/styles.css",
};
const BUILT = [
  "package.json",
  "LICENSE",
  "dist/shell/index.d.ts",
  "dist/shell/index.js",
  "dist/styles.css",
];

describe("exportTargets", () => {
  it("lists every path an exports map points to, nested conditions included", () => {
    expect(exportTargets(EXPORTS)).toEqual([
      "dist/shell/index.d.ts",
      "dist/shell/index.js",
      "dist/styles.css",
    ]);
  });
});

describe("judgePack", () => {
  it("passes a package that ships its built files, its manifest and its license", () => {
    expect(judgePack(BUILT, EXPORTS)).toEqual([]);
  });

  it("reports a source file that would ship", () => {
    const messages = judgePack([...BUILT, "src/shell/shell.tsx"], EXPORTS).map((v) => v.message);
    expect(messages).toEqual(["src/shell/shell.tsx would ship, and it is not built output"]);
  });

  it("reports a package that is not built", () => {
    const messages = judgePack(["package.json", "LICENSE"], {}).map((v) => v.message);
    expect(messages).toEqual(["nothing under dist/ would ship: the package is not built"]);
  });

  it("reports an export that points to a file that would not ship", () => {
    const messages = judgePack(BUILT.slice(0, 4), EXPORTS).map((v) => v.message);
    expect(messages).toEqual(["exports names dist/styles.css, which would not ship"]);
  });
});
