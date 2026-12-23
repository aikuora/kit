import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import {
  expectMarksAt3,
  expectSvgTextAa,
  measured,
  mountChart,
  tableRows,
} from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { BarChart } from "./index.ts";

afterEach(unmountAll);

const DAYS = ["Dec 15", "Dec 16", "Dec 17", "Dec 18", "today"];

function Tokens({ values = [5, 3, 4, 2, 6], max }: { values?: number[]; max?: number }) {
  return (
    <BarChart.Root
      label="Tokens per day"
      categories={DAYS}
      series={[{ key: "tokens", label: "Tokens", values }]}
      unit="count"
      mark={4}
      max={max}
    />
  );
}

function Languages() {
  return (
    <BarChart.Root
      label="Publications by language"
      categories={["Mon", "Tue"]}
      series={[
        { key: "python", label: "Python", values: [3, 4] },
        { key: "rust", label: "Rust", values: [1, 0] },
      ]}
      unit="count"
    />
  );
}

const said = (host: HTMLElement) =>
  [...host.querySelectorAll("svg text")].map((text) => text.textContent);

describe("BarChart", () => {
  it("is a figure named by its label, whose values a screen reader reads as a table", async () => {
    const host = mountChart(<Tokens />);
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Tokens per day");
    expect(tableRows(figure)).toEqual([
      ["", ...DAYS],
      ["Tokens", "5", "3", "4", "2", "6"],
    ]);
    expect(find(figure, "th[aria-current=true]").textContent).toBe("today");
    expect(find(figure, "svg").closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("draws a value axis at round whole values with a guide each, and the categories under it", async () => {
    const host = mountChart(<Tokens />);
    await measured(host);
    expect(said(host)).toEqual(["0", "2", "4", "6", ...DAYS]);
    expect(host.querySelectorAll("line")).toHaveLength(4);
  });

  it("stands its bars wider than the room between them, across the whole plot", async () => {
    const host = mountChart(<Tokens />);
    await measured(host);
    const bars = [...host.querySelectorAll("rect")].map((bar) => bar.getBoundingClientRect());
    const gap = bars[1]!.left - bars[0]!.right;
    expect(bars[0]!.width).toBeGreaterThan(gap * 2);
    const plot = find(host, "line").getBoundingClientRect();
    expect(bars[0]!.left - plot.left).toBeLessThan(gap);
    expect(plot.right - bars.at(-1)!.right).toBeLessThan(gap);
  });

  it("draws the marked bar of one series in the first color and the others in the dim line", async () => {
    const host = mountChart(<Tokens />);
    await measured(host);
    const fills = [...host.querySelectorAll("rect")].map((bar) => getComputedStyle(bar).fill);
    const figure = find(host, "figure");
    expect(sameColor(fills[4]!, tokenAt(figure, "--ui-chart-1"))).toBe(true);
    expect(
      fills.slice(0, 4).every((fill) => sameColor(fill, tokenAt(figure, "--ui-line-dim"))),
    ).toBe(true);
  });

  it("stacks its series, a part per value, and names each in a legend", async () => {
    const host = mountChart(<Languages />);
    await measured(host);
    expect(host.querySelectorAll("rect")).toHaveLength(3);
    expect([...host.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
      "Python",
      "Rust",
    ]);
  });

  it("draws no bar for a value below zero, which its table still says", async () => {
    const host = mountChart(<Tokens values={[-3, 4, 0, 0, 0]} />);
    await measured(host);
    expect(host.querySelectorAll("rect")).toHaveLength(1);
    expect(tableRows(host)[1]).toContain("-3");
  });

  it("names zero alone and draws no bar when nothing happened", async () => {
    const host = mountChart(<Tokens values={[0, 0, 0, 0, 0]} />);
    await measured(host);
    expect(said(host)).toEqual(["0", ...DAYS]);
    expect(host.querySelectorAll("rect")).toHaveLength(0);
  });

  it("reaches a shared max, so charts side by side compare", async () => {
    const host = mountChart(<Tokens max={20} />);
    await measured(host);
    expect(said(host)).toContain("20");
  });

  it("fits a narrow column, the table a screen reader reads included", async () => {
    const host = mountChart(
      <div style={{ position: "relative", overflow: "auto" }}>
        <Tokens />
      </div>,
      { width: 200 },
    );
    await measured(host);
    const column = host.firstElementChild!.firstElementChild!;
    expect(column.scrollWidth).toBe(column.clientWidth);
    expect(find(host, "svg").getBoundingClientRect().width).toBeLessThanOrEqual(200);
  });

  it.each(THEME_MODES)(
    "draws its bars at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      for (const chart of [<Tokens key="one" />, <Languages key="stacked" />]) {
        const host = mountChart(chart, { name, mode });
        await measured(host);
        expectMarksAt3(host, "rect", label);
        expectSvgTextAa(host, label);
      }
      const legend = mountChart(<Languages />, { name, mode });
      expectAaContrast(find(legend, "ul"), label);
    },
  );
});
