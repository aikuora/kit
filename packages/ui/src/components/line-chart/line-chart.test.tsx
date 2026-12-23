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
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { LineChart } from "./index.ts";

afterEach(unmountAll);

const DAYS = ["Dec 15", "Dec 16", "Dec 17", "today"];
const RUNS = [
  { key: "runs", label: "Runs", values: [410, 452, 330, 620] },
  { key: "failed", label: "Failed", values: [12, 8, 15, 4] },
] as const;

function Runs({ shape, mark = 3 }: { shape?: "line" | "area"; mark?: number }) {
  return (
    <LineChart.Root
      label="Runs per day"
      categories={DAYS}
      series={RUNS}
      unit="count"
      mark={mark}
      shape={shape}
    />
  );
}

describe("LineChart", () => {
  it("is a figure named by its label, whose values a screen reader reads as a table", async () => {
    const host = mountChart(<Runs />);
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Runs per day");
    expect(tableRows(figure)).toEqual([
      ["", ...DAYS],
      ["Runs", "410", "452", "330", "620"],
      ["Failed", "12", "8", "15", "4"],
    ]);
    expect(find(figure, "th[aria-current=true]").textContent).toBe("today");
  });

  it("draws a line per series, and the marker of what matters at its point", async () => {
    const host = mountChart(<Runs />);
    await measured(host);
    expect(host.querySelectorAll("path")).toHaveLength(2);
    expect(host.querySelectorAll("circle:not(li circle)")).toHaveLength(2);
    expect([...host.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
      "Runs",
      "Failed",
    ]);
  });

  it("as an area lays a fill under each line", async () => {
    const host = mountChart(<Runs shape="area" />);
    await measured(host);
    const paths = [...host.querySelectorAll("path")];
    expect(paths).toHaveLength(4);
    expect(paths.filter((path) => getComputedStyle(path).fill === "none")).toHaveLength(2);
  });

  it("names and marks none of its categories when the mark is past them", async () => {
    const host = mountChart(<Runs mark={9} />);
    await measured(host);
    expect(host.querySelector("th[aria-current]")).toBeNull();
    expect(host.querySelectorAll("svg[width] circle")).toHaveLength(0);
  });

  it.each(THEME_MODES)(
    "draws its lines at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(<Runs />, { name, mode });
      await measured(host);
      expectMarksAt3(host, "svg[width] path", label, "stroke");
      expectSvgTextAa(host, label);
      expectAaContrast(find(host, "ul"), label);
    },
  );
});
