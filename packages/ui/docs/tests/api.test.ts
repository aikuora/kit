import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { readApi } from "../build/api.ts";

const ROOT = join(import.meta.dirname, "..");
const api = readApi(join(ROOT, "tsconfig.json"), join(ROOT, "build", "ui-types.ts"));

const names = (component: string, part: string | null): string[] =>
  (api[component] ?? []).filter((row) => row.part === part).map((row) => row.name);

describe("the props read from @aikuora/ui's types", () => {
  it("lists the variants of a part, which no declaration documents", () => {
    expect(names("Button", "Root")).toEqual(
      expect.arrayContaining(["variant", "size", "block", "loading", "render", "className"]),
    );
  });

  it("lists each part of a component made of parts", () => {
    expect(new Set((api.Facts ?? []).map((row) => row.part))).toEqual(
      new Set(["Root", "Item", "Label", "Value"]),
    );
  });

  it("lists the props of a component of one piece, with no part", () => {
    expect(names("Surface", null)).toEqual(expect.arrayContaining(["tone", "padding"]));
  });

  it("leaves out the attributes the DOM element takes, which React's types declare", () => {
    expect(names("Button", "Root")).not.toContain("onClick");
    expect(names("Surface", null)).not.toContain("id");
  });

  it("carries a prop's type and what its comment says", () => {
    const loading = api.Button?.find((row) => row.name === "loading");
    expect(loading?.type).toBe("boolean");
    expect(loading?.description).toContain("spinner");
  });

  it.each(["BarChart", "LineChart", "ScatterChart", "RadarChart", "ComparisonChart"])(
    "lists the density of %s, what each of its values draws and that it is comfortable unless set",
    (chart) => {
      const density = api[chart]?.find((row) => row.name === "density");
      expect(density?.type).toBe("ChartDensity");
      expect(density?.description).toMatch(/`comfortable`.*`compact`/);
      expect(density?.defaultValue).toBe("'comfortable'");
    },
  );
});
