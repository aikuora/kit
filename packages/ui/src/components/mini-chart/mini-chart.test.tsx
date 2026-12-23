import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectMarksAt3, mountChart } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { MiniChart } from "./index.ts";

afterEach(unmountAll);

const VALUES = [3, 5, 4, 8];

describe("MiniChart", () => {
  it("says its label and its marked value, the last by default, and hides its drawing", () => {
    const host = mountChart(
      <>
        <MiniChart.Root label="Runs" values={VALUES} unit="count" />
        <MiniChart.Root shape="bar" label="Publications" values={VALUES} unit="count" mark={1} />
      </>,
    );
    expect(host.textContent).toBe("Runs: 8Publications: 5");
    for (const svg of host.querySelectorAll("svg")) {
      expect(svg.closest("[aria-hidden=true]")).not.toBeNull();
    }
  });

  it("draws a line, an area under it, or a bar per value with the marked one in the first color", () => {
    const host = mountChart(
      <>
        <MiniChart.Root label="Runs" values={VALUES} unit="count" />
        <MiniChart.Root shape="area" label="Approvals" values={VALUES} unit="count" />
        <MiniChart.Root shape="bar" label="Publications" values={VALUES} unit="count" mark={1} />
      </>,
    );
    const [line, area, bars] = [...host.querySelectorAll("svg")];
    expect(line!.querySelectorAll("path")).toHaveLength(1);
    expect(area!.querySelectorAll("path")).toHaveLength(2);
    const fills = [...bars!.querySelectorAll("rect")].map((bar) => getComputedStyle(bar).fill);
    expect(fills).toHaveLength(4);
    const first = tokenAt(bars!, "--ui-chart-1");
    expect(fills.map((fill) => sameColor(fill, first))).toEqual([false, true, false, false]);
  });

  it.each(THEME_MODES)("draws its marks at 3:1 in $label", ({ name, mode, label }) => {
    const host = mountChart(
      <>
        <MiniChart.Root label="Runs" values={VALUES} unit="count" />
        <MiniChart.Root shape="bar" label="Publications" values={VALUES} unit="count" />
      </>,
      { name, mode },
    );
    expectMarksAt3(host, "path", label, "stroke");
    expectMarksAt3(host, "rect", label);
    expect(find(host, "svg").getBoundingClientRect().height).toBeGreaterThan(0);
  });
});
