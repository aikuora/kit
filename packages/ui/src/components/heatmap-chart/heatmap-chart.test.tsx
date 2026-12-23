import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, mountChart, tableRows } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { HeatmapChart } from "./index.ts";

afterEach(unmountAll);

function Hours() {
  return (
    <HeatmapChart.Root
      label="Runs by hour"
      rows={["Mon", "Tue"]}
      columns={["8", "10", "12"]}
      values={[
        [0, 4, 8],
        [2, 8, 1],
      ]}
      unit="count"
      mark={2}
    />
  );
}

const cellsOf = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>("[data-cell]")];

describe("HeatmapChart", () => {
  it("is a figure named by its label, whose values a screen reader reads as a table", () => {
    const figure = find(mountChart(<Hours />), "figure");
    expect(figure.getAttribute("aria-label")).toBe("Runs by hour");
    expect(tableRows(figure)).toEqual([
      ["", "8", "10", "12"],
      ["Mon", "0", "4", "8"],
      ["Tue", "2", "8", "1"],
    ]);
    expect(find(figure, "th[aria-current=true]").textContent).toBe("12");
  });

  it("draws a cell per row and column, sunk when it held nothing, in four steps by its share", () => {
    const host = mountChart(<Hours />);
    const cells = cellsOf(host);
    expect(cells).toHaveLength(6);
    const colorOf = (index: number) => getComputedStyle(cells[index]!).backgroundColor;
    expect(sameColor(colorOf(0), tokenAt(cells[0]!, "--ui-surface-3"))).toBe(true);
    expect(sameColor(colorOf(2), tokenAt(cells[0]!, "--ui-chart-level-4"))).toBe(true);
    expect(sameColor(colorOf(1), tokenAt(cells[0]!, "--ui-chart-level-2"))).toBe(true);
    expect(sameColor(colorOf(5), tokenAt(cells[0]!, "--ui-chart-level-1"))).toBe(true);
  });

  it("names the marked column in the ink and the others muted", () => {
    const host = mountChart(<Hours />);
    const heads = [...host.querySelectorAll("[aria-hidden] span")].filter((span) =>
      ["8", "10", "12"].includes(span.textContent ?? ""),
    );
    const ink = tokenAt(heads[0]!, "--ui-ink");
    expect(heads.map((head) => sameColor(getComputedStyle(head).color, ink))).toEqual([
      false,
      false,
      true,
    ]);
  });

  it.each(THEME_MODES)(
    "draws its busy cells at 3:1 and its words at AA in $label",
    ({ name, mode, label }) => {
      const host = mountChart(<Hours />, { name, mode });
      for (const cell of cellsOf(host).filter((_, index) => index !== 0)) {
        cell.setAttribute("data-busy", "");
      }
      expectMarksAt3(host, "[data-busy]", label, "background");
      expectAaContrast(find(host, "figure > div[aria-hidden]"), label);
    },
  );
});
