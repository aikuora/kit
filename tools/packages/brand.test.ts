import { describe, expect, it } from "vite-plus/test";

import { judgeText } from "./brand.ts";

describe("judgeText", () => {
  it("reports a line that names the engine in any case, at its line", () => {
    expect(judgeText("packages/ui/src/a.ts", "const a = 1;\n// the ENGINE logo\n")).toEqual([
      {
        path: "packages/ui/src/a.ts",
        line: 2,
        rule: "brand",
        message: "names the engine: // the ENGINE logo",
      },
    ]);
  });

  it("passes a text that never names it", () => {
    expect(judgeText("packages/ui/src/a.ts", "const approve = 1;\n")).toEqual([]);
  });
});
