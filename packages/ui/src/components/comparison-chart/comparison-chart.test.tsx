import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, mountChart, plain } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { ComparisonChart } from "./index.ts";

afterEach(unmountAll);

const ITEMS = [
  { key: "astro", label: "Astro" },
  { key: "next", label: "Next.js" },
] as const;

const METRICS = [
  {
    key: "load",
    label: "Load",
    unit: "duration",
    better: "less",
    values: { astro: 0.8, next: 1.4 },
  },
  {
    key: "size",
    label: "Size",
    unit: "bytes",
    better: "less",
    values: { astro: 40_000, next: 90_000 },
  },
  {
    key: "maturity",
    label: "Maturity",
    unit: "count",
    better: "more",
    values: { astro: 6, next: 9 },
  },
] as const;

const WORDS = { metric: "Measure", more: "More is better", less: "Less is better" };

function Compared({
  onSelect,
  density,
}: {
  onSelect?: (key: string) => void;
  density?: "comfortable" | "compact";
}) {
  const [selected, setSelected] = useState<string>();
  return (
    <ComparisonChart.Root
      density={density}
      label="Frameworks"
      items={ITEMS}
      metrics={METRICS}
      words={WORDS}
      selected={selected}
      onSelect={(key) => {
        setSelected(key);
        onSelect?.(key);
      }}
    />
  );
}

const spoken = (element: Element) => plain(element.textContent);
const rowOf = (host: HTMLElement, name: string) =>
  [...host.querySelectorAll<HTMLElement>("button[aria-pressed]")].find((row) =>
    row.textContent?.startsWith(name),
  )!;

describe("ComparisonChart", () => {
  it("draws its rows 40 px high and 8 px apart unless set, and 32 px and 4 px when compact", () => {
    const rowsOf = (density?: "comfortable" | "compact") => {
      const host = mountChart(<Compared density={density} />);
      const [first, second] = [rowOf(host, "Astro"), rowOf(host, "Next.js")].map((row) =>
        row.getBoundingClientRect(),
      );
      return { height: first!.height, gap: second!.top - first!.bottom };
    };
    expect(rowsOf()).toEqual({ height: 40, gap: 8 });
    expect(rowsOf("compact")).toEqual({ height: 32, gap: 4 });
  });

  it("is a group named by its label that compares by one measure at a time, saying which way is better", async () => {
    const host = mountChart(<Compared />);
    const group = find(host, "[role=group][aria-label=Frameworks]");
    expect(spoken(rowOf(group, "Astro"))).toBe("Astro800 ms");
    expect(group.textContent).toContain("Less is better");
    const measure = find(group, "[role=group][aria-label=Measure]");
    await userEvent.click(
      [...measure.querySelectorAll("button")].find((b) => b.textContent === "Maturity")!,
    );
    expect(spoken(rowOf(group, "Next.js"))).toBe("Next.js9");
    expect(group.textContent).toContain("More is better");
  });

  it("draws each bar as long as its share of the highest, the best in the first color", () => {
    const host = mountChart(<Compared />);
    const bars = [...host.querySelectorAll("rect")];
    expect(Number(bars[0]!.getAttribute("width"))).toBeCloseTo((0.8 / 1.4) * 100);
    expect(Number(bars[1]!.getAttribute("width"))).toBe(100);
    const svgs = [...host.querySelectorAll("svg")];
    const first = tokenAt(svgs[0]!, "--ui-chart-1");
    expect(svgs.map((svg) => sameColor(getComputedStyle(svg).fill, first))).toEqual([true, false]);
  });

  it("picks an item by a click or by the keyboard, pressed while it is the one picked", async () => {
    const onSelect = vi.fn<(key: string) => void>();
    const host = mountChart(<Compared onSelect={onSelect} />);
    const next = rowOf(host, "Next.js");
    expect(next.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(next);
    expect(onSelect).toHaveBeenLastCalledWith("next");
    expect(next.getAttribute("aria-pressed")).toBe("true");
    const astro = rowOf(host, "Astro");
    astro.focus();
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("astro");
    expect([astro, next].map((row) => row.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  });

  it("draws plain rows, with no button, when nothing is picked from it", () => {
    const host = mountChart(
      <ComparisonChart.Root
        label="Frameworks"
        items={ITEMS}
        metrics={[METRICS[0]]}
        words={WORDS}
      />,
    );
    expect(host.querySelectorAll("button")).toHaveLength(0);
    expect(host.querySelectorAll("[role=group]")).toHaveLength(1);
  });

  it.each(THEME_MODES)(
    "draws its bars at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(<Compared />, { name, mode });
      await userEvent.click(rowOf(host, "Next.js"));
      expectMarksAt3(host, "svg", label);
      expectAaContrast(find(host, "[role=group]"), label);
    },
  );
});
