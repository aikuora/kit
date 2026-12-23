import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, measured, mountChart, tableRows } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { FunnelChart } from "./index.ts";

afterEach(unmountAll);

function Adoption() {
  return (
    <FunnelChart.Root
      label="Adoption"
      steps={[
        { key: "a", label: "Signed up", value: 1284 },
        { key: "b", label: "Made a workspace", value: 912 },
        { key: "c", label: "Came back", value: 321 },
      ]}
      unit="count"
      measure="People"
    />
  );
}

describe("FunnelChart", () => {
  it("is a figure named by its label, whose values a screen reader reads as a table", async () => {
    const host = mountChart(<Adoption />);
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Adoption");
    expect(tableRows(figure)).toEqual([
      ["", "People"],
      ["Signed up", "1,284"],
      ["Made a workspace", "912"],
      ["Came back", "321"],
    ]);
  });

  it("draws each step as long as its share of the first, all in the first color", async () => {
    const host = mountChart(<Adoption />);
    await measured(host);
    const bars = [...host.querySelectorAll("rect")];
    const widths = bars.map((bar) => bar.getBoundingClientRect().width);
    expect(widths[1]! / widths[0]!).toBeCloseTo(912 / 1284, 2);
    expect(widths[2]! / widths[0]!).toBeCloseTo(321 / 1284, 2);
    const first = tokenAt(bars[0]!, "--ui-chart-1");
    expect(bars.every((bar) => sameColor(getComputedStyle(bar).fill, first))).toBe(true);
  });

  it.each(THEME_MODES)(
    "draws its bars at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(<Adoption />, { name, mode });
      await measured(host);
      expectMarksAt3(host, "rect", label);
      expectAaContrast(find(host, "figure > div[aria-hidden]"), label);
    },
  );
});
