import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectMarksAt3, mountChart } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { ActivityStrip } from "./index.ts";

afterEach(unmountAll);

function Work() {
  return (
    <ActivityStrip.Root
      label="Work"
      days={[
        { label: "Nov 20: nothing", value: 0 },
        { label: "Nov 21: 1 h", value: 1 },
        { label: "today: 4 h", value: 4 },
      ]}
      mark={2}
    />
  );
}

const cellsOf = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>("[data-cell]")];

describe("ActivityStrip", () => {
  it("is a list named by its label of days a screen reader reads as written, today current", () => {
    const list = find(mountChart(<Work />), "ol");
    expect(list.getAttribute("aria-label")).toBe("Work");
    const days = [...list.querySelectorAll("li")];
    expect(days.map((day) => day.textContent)).toEqual([
      "Nov 20: nothing",
      "Nov 21: 1 h",
      "today: 4 h",
    ]);
    expect(days.map((day) => day.getAttribute("aria-current"))).toEqual([null, null, "date"]);
  });

  it("sinks a day with nothing and steps the others by their share of the busiest", () => {
    const host = mountChart(<Work />);
    const cells = cellsOf(host);
    const colorOf = (index: number) => getComputedStyle(cells[index]!).backgroundColor;
    expect(sameColor(colorOf(0), tokenAt(host.firstElementChild!, "--ui-surface-3"))).toBe(true);
    expect(sameColor(colorOf(1), tokenAt(host.firstElementChild!, "--ui-chart-level-1"))).toBe(
      true,
    );
    expect(sameColor(colorOf(2), tokenAt(host.firstElementChild!, "--ui-chart-level-4"))).toBe(
      true,
    );
  });

  it("lays its days at equal widths, the marked one with a dot under it", () => {
    const host = mountChart(<Work />);
    const widths = cellsOf(host).map((cell) => Math.round(cell.getBoundingClientRect().width));
    expect(new Set(widths).size).toBe(1);
    const drawn = [...host.querySelectorAll("li > span:nth-child(2)")].map(
      (dot) => getComputedStyle(dot).backgroundColor !== "rgba(0, 0, 0, 0)",
    );
    expect(drawn).toEqual([false, false, true]);
  });

  it.each(THEME_MODES)("draws its busy days at 3:1 in $label", ({ name, mode, label }) => {
    const host = mountChart(<Work />, { name, mode });
    cellsOf(host).forEach((cell, index) => index > 0 && cell.setAttribute("data-busy", ""));
    expectMarksAt3(host, "[data-busy]", label, "background");
    const dot = find(host, "li[aria-current] > span:nth-child(2)");
    dot.setAttribute("data-dot", "");
    expectMarksAt3(host, "[data-dot]", label, "background");
  });
});
