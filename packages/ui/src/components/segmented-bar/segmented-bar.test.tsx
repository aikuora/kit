import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, measured, mountChart, plain } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { SegmentedBar } from "./index.ts";

afterEach(unmountAll);

const LANGUAGES = [
  { key: "py", label: "Python", value: 52 },
  { key: "ts", label: "TypeScript", value: 31 },
  { key: "rs", label: "Rust", value: 17 },
] as const;

const spoken = (element: Element) => plain(element.textContent);

describe("SegmentedBar", () => {
  it("is a figure named by its label that says each part with its share and its value", async () => {
    const host = mountChart(
      <SegmentedBar.Root label="Languages" segments={LANGUAGES} unit="count" />,
      {
        language: "es",
      },
    );
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Languages");
    expect([...figure.querySelectorAll("li")].map(spoken)).toEqual([
      "Python 52 % 52",
      "TypeScript 31 % 31",
      "Rust 17 % 17",
    ]);
  });

  it("lays a part per value, each as long as its share, with a gap between them", async () => {
    const host = mountChart(
      <SegmentedBar.Root label="Languages" segments={LANGUAGES} unit="count" />,
    );
    await measured(host);
    const parts = [...host.querySelectorAll("rect")].map((part) => part.getBoundingClientRect());
    expect(parts).toHaveLength(3);
    expect(parts[1]!.width / parts[0]!.width).toBeCloseTo(31 / 52, 1);
    expect(parts[1]!.left - parts[0]!.right).toBeGreaterThan(0);
  });

  it("draws no part for a value of nothing", async () => {
    const host = mountChart(
      <SegmentedBar.Root
        label="Languages"
        segments={[
          { key: "py", label: "Python", value: 3 },
          { key: "rs", label: "Rust", value: 0 },
        ]}
        unit="count"
      />,
    );
    await measured(host);
    expect(host.querySelectorAll("rect")).toHaveLength(1);
  });

  it.each(THEME_MODES)(
    "draws its parts at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(
        <SegmentedBar.Root label="Languages" segments={LANGUAGES} unit="count" />,
        {
          name,
          mode,
        },
      );
      await measured(host);
      expectMarksAt3(host, "rect", label);
      expectMarksAt3(host, "li circle", label);
      expectAaContrast(find(host, "ul"), label);
    },
  );
});
