import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, measured, mountChart, plain } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { PieChart } from "./index.ts";

afterEach(unmountAll);

const LANGUAGES = [
  { key: "py", label: "Python", value: 52 },
  { key: "ts", label: "TypeScript", value: 31 },
  { key: "rs", label: "Rust", value: 17 },
] as const;

const spoken = (element: Element) => plain(element.textContent);

describe("PieChart", () => {
  it("centers its legend 16 px under the pie", async () => {
    const host = mountChart(<PieChart.Root label="Languages" segments={LANGUAGES} unit="count" />);
    await measured(host);
    const pie = find(host, "svg[width]").getBoundingClientRect();
    const names = [...host.querySelectorAll("li")].map((item) => item.getBoundingClientRect());
    const left = Math.min(...names.map((name) => name.left));
    const right = Math.max(...names.map((name) => name.right));
    expect(find(host, "ul").getBoundingClientRect().top - pie.bottom).toBe(16);
    expect(Math.abs((left + right) / 2 - (pie.left + pie.right) / 2)).toBeLessThan(1);
  });

  it.each(["pie", "donut"] as const)(
    "as a %s draws a part per value and says each share and value",
    async (shape) => {
      const host = mountChart(
        <PieChart.Root label="Languages" segments={LANGUAGES} unit="count" shape={shape} />,
      );
      await measured(host);
      const figure = find(host, "figure");
      expect(figure.getAttribute("aria-label")).toBe("Languages");
      expect(figure.querySelectorAll("svg[width] path")).toHaveLength(3);
      expect([...figure.querySelectorAll("li")].map(spoken)).toEqual([
        "Python 52% 52",
        "TypeScript 31% 31",
        "Rust 17% 17",
      ]);
    },
  );

  it("leaves a donut's middle open", async () => {
    const host = mountChart(
      <PieChart.Root label="Languages" segments={LANGUAGES} unit="count" shape="donut" />,
    );
    await measured(host);
    const svg = find(host, "svg[width]");
    const box = svg.getBoundingClientRect();
    const middle = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    expect(middle?.tagName).not.toBe("path");
  });

  it("draws no part for a value of nothing", async () => {
    const host = mountChart(
      <PieChart.Root
        label="Languages"
        segments={[
          { key: "py", label: "Python", value: 3 },
          { key: "rs", label: "Rust", value: 0 },
        ]}
        unit="count"
      />,
    );
    await measured(host);
    expect(host.querySelectorAll("svg[width] path")).toHaveLength(1);
  });

  it.each(THEME_MODES)(
    "draws its parts at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(
        <PieChart.Root label="Languages" segments={LANGUAGES} unit="count" />,
        {
          name,
          mode,
        },
      );
      await measured(host);
      expectMarksAt3(host, "svg[width] path", label);
      expectAaContrast(find(host, "ul"), label);
    },
  );
});
