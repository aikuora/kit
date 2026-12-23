import { describe, expect, it } from "vite-plus/test";

import { isTest } from "./sources.ts";

describe("isTest", () => {
  it("takes a `*.test.*` file or a file in a `tests` folder for a test, and nothing else", () => {
    const paths = [
      "packages/ui/src/button/button.tsx",
      "packages/ui/src/button/button.test.tsx",
      "packages/ui/tests/apps/plain.ts",
      "packages/ui/src/theme/theme.css",
      "tools/packages/main.ts",
      "README.md",
    ];
    expect(paths.filter((path) => isTest(path))).toEqual([
      "packages/ui/src/button/button.test.tsx",
      "packages/ui/tests/apps/plain.ts",
    ]);
  });
});
