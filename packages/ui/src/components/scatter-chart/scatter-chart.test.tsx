import { afterEach, describe, expect, it } from "vite-plus/test";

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
import { ScatterChart } from "./index.ts";

afterEach(unmountAll);

function Frameworks({ density }: { density?: "comfortable" | "compact" }) {
  return (
    <ScatterChart.Root
      density={density}
      label="Size and load"
      points={[
        { key: "astro", label: "Astro", x: 40, y: 0.8 },
        { key: "next", label: "Next.js", x: 90, y: 1.4 },
        { key: "remix", label: "Remix", x: 60, y: 1.1 },
      ]}
      x={{ label: "Packages", unit: "count" }}
      y={{ label: "Load", unit: "duration" }}
      mark="astro"
    />
  );
}

describe("ScatterChart", () => {
  it("is 224 px tall unless set, and 128 px tall when compact", async () => {
    const heightOf = async (density?: "comfortable" | "compact") => {
      const host = mountChart(<Frameworks density={density} />);
      await measured(host);
      return find(host, "svg[width]").getBoundingClientRect().height;
    };
    expect(await heightOf()).toBe(224);
    expect(await heightOf("compact")).toBe(128);
  });

  it("is a figure named by its label that reads each point with its two values", async () => {
    const host = mountChart(<Frameworks />, { language: "es" });
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Size and load");
    expect(tableRows(figure)).toEqual([
      ["", "Packages", "Load"],
      ["Astro", "40", "800 ms"],
      ["Next.js", "90", "1,4 s"],
      ["Remix", "60", "1,1 s"],
    ]);
  });

  it("names what each axis measures over the plot, and marks the point that matters", async () => {
    const host = mountChart(<Frameworks />);
    await measured(host);
    const said = [...host.querySelectorAll("svg text")].map((text) => text.textContent);
    expect(said[0]).toBe("Load");
    expect(said).toContain("Packages");
    // Two points, and the marked one as a dot in its ring.
    expect(host.querySelectorAll("circle")).toHaveLength(4);
  });

  it("says the marked point's row is the current one in its table", async () => {
    const host = mountChart(<Frameworks />);
    await measured(host);
    const current = [...host.querySelectorAll("tbody th[aria-current]")];
    expect(current.map((row) => [row.textContent, row.getAttribute("aria-current")])).toEqual([
      ["Astro", "true"],
    ]);
  });

  it.each(THEME_MODES)(
    "draws its points at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(<Frameworks />, { name, mode });
      await measured(host);
      const circles = [...host.querySelectorAll("circle")];
      for (const circle of circles.filter((circle) => Number(circle.getAttribute("r")) < 8)) {
        circle.setAttribute("data-point", "");
      }
      expectMarksAt3(host, "[data-point]", label);
      expectSvgTextAa(host, label);
    },
  );
});
