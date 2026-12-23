import { describe, expect, it } from "vite-plus/test";

import { colorsIn, judgeText } from "./colors.ts";

describe("colorsIn", () => {
  it.each([
    ["#fff", "#fff"],
    ["#1a2b3c80", "#1a2b3c80"],
    ["oklch(0.5 0 0)", "oklch("],
    ["color-mix(in oklab, var(--ui-accent), black 10%)", "color-mix("],
    ["rebeccapurple", "rebeccapurple"],
  ])("finds %s in a CSS value", (value, found) => {
    expect(colorsIn(value, true)).toContain(found);
  });

  it("leaves the theme's own tokens, transparent and currentColor alone", () => {
    expect(colorsIn("var(--ui-ink)", true)).toEqual([]);
    expect(colorsIn("transparent", true)).toEqual([]);
    expect(colorsIn("currentColor", true)).toEqual([]);
    expect(colorsIn("ak:bg-surface-1 ak:text-ink ak:hover:bg-accent-hover", false)).toEqual([]);
  });

  it("finds a palette class in a string of code", () => {
    expect(colorsIn("ak:bg-white ak:text-red-500", false)).toEqual([
      "ak:bg-white",
      "ak:text-red-500",
    ]);
  });

  it("counts a system color's name only where it is a CSS value", () => {
    expect(colorsIn("highlight", true)).toEqual(["highlight"]);
    expect(colorsIn("highlight", false)).toEqual([]);
  });

  it("does not take white-space for a color", () => {
    expect(colorsIn("white-space", true)).toEqual([]);
  });
});

describe("judgeText", () => {
  it("reports a literal color of a stylesheet at its line", () => {
    expect(judgeText("packages/ui/src/a.css", ".a {\n  color: #fff;\n}\n")).toEqual([
      {
        path: "packages/ui/src/a.css",
        line: 2,
        rule: "colors",
        message: "a literal color, `#fff`: colors come from the theme's tokens",
      },
    ]);
  });

  it("reports a literal color in a string of code, and none in a comment", () => {
    const text = '// the page is white\nconst a = "oklch(0.5 0 0)";\n';
    expect(judgeText("packages/ui/src/a.ts", text).map((violation) => violation.line)).toEqual([2]);
  });

  it("passes code and styles that use the theme's tokens only", () => {
    const text = 'const a = "ak:bg-surface-1 ak:text-ink";\n';
    expect(judgeText("packages/ui/src/a.ts", text)).toEqual([]);
    expect(judgeText("packages/ui/src/a.css", ".a { color: var(--ui-ink); }\n")).toEqual([]);
  });
});
