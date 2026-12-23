import { afterEach, describe, expect, it } from "vite-plus/test";

import { measured, mountChart } from "../../testing/charts.tsx";
import { contrastRatio, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt, unconditionalAt } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { tooClose } from "../../testing/vision.ts";
import { Theme } from "../../theme/index.ts";
import {
  CategoryChart,
  namedCategories,
  ringParts,
  ringShare,
  spokeAt,
  valueAxis,
} from "./index.ts";
import type { ChartDensity } from "./index.ts";

afterEach(unmountAll);

describe("the axes of a chart", () => {
  it("reach a round value past the highest, from zero, named at even steps", () => {
    const axis = valueAxis([3, 41, 17], 100);
    expect(axis.ticks).toEqual([0, 10, 20, 30, 40, 50]);
    expect(axis.at(0)).toBe(100);
    expect(axis.at(50)).toBe(0);
  });

  it("name only whole values when its values are never split", () => {
    expect(valueAxis([1, 2], 100).ticks).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(valueAxis([1, 2], 100, { whole: true }).ticks).toEqual([0, 1, 2]);
    expect(valueAxis([1], 100, { whole: true }).ticks).toEqual([0, 1]);
  });

  it("name zero alone when every value is zero", () => {
    const axis = valueAxis([0, 0, 0], 100, { whole: true });
    expect(axis.ticks).toEqual([0]);
    expect(axis.at(0)).toBe(100);
  });

  it("name every category when they are few, and five with the marked one when they are many", () => {
    expect(namedCategories(5, 4)).toEqual([0, 1, 2, 3, 4]);
    expect(namedCategories(14, 12)).toEqual([0, 3, 7, 12, 13]);
    expect(namedCategories(14, 13)).toEqual([0, 3, 7, 10, 13]);
    expect(namedCategories(14, undefined)).toEqual([0, 3, 7, 10, 13]);
  });
});

describe("the geometry of round charts", () => {
  it("splits a ring by shares and draws none for a part of nothing", () => {
    const parts = ringParts([2, 0, 1], 50, 30, 2);
    expect(parts[0]).not.toBe("");
    expect(parts[1]).toBe("");
    expect(parts[2]).not.toBe("");
  });

  it("draws a share past one as the whole ring", () => {
    expect(ringShare(1.2, 50, 30)).toBe(ringShare(1, 50, 30));
    expect(ringShare(0, 50, 30)).not.toBe(ringShare(1, 50, 30));
  });

  it("starts the spokes upward and goes clockwise", () => {
    const [x0, y0] = spokeAt(0, 4, 10);
    const [x1, y1] = spokeAt(1, 4, 10);
    expect([Math.round(x0), Math.round(y0)]).toEqual([0, -10]);
    expect([Math.round(x1), Math.round(y1)]).toEqual([10, 0]);
  });
});

// The grounds a chart sits on: the page, a panel and a raised panel.
const GROUNDS = ["--ui-bg", "--ui-surface-1", "--ui-surface-2"] as const;
const SERIES = ["--ui-chart-1", "--ui-chart-2", "--ui-chart-3", "--ui-chart-4"];
const LEVELS = [
  "--ui-chart-level-1",
  "--ui-chart-level-2",
  "--ui-chart-level-3",
  "--ui-chart-level-4",
];
const MARKS = [...SERIES, ...LEVELS, "--ui-line-dim"];

describe("the colors of a chart's series", () => {
  it.each(THEME_MODES)(
    "stand at 3:1 or more on every ground in $label",
    ({ name, mode, label }) => {
      const theme = find(
        mount(<Theme name={name} mode={mode} data-testid="theme" />),
        "[data-testid=theme]",
      );
      const ratios = MARKS.flatMap((mark) =>
        GROUNDS.map((ground) => ({
          mark,
          ground,
          ratio: contrastRatio(toRgba(tokenAt(theme, mark)), toRgba(tokenAt(theme, ground))),
        })),
      );
      expect(
        ratios.filter(({ ratio }) => ratio < 3),
        label,
      ).toEqual([]);
    },
  );

  it.each(THEME_MODES)(
    "are apart from one another, also as each dichromat sees them, in $label",
    ({ name, mode, label }) => {
      const theme = find(
        mount(<Theme name={name} mode={mode} data-testid="theme" />),
        "[data-testid=theme]",
      );
      expect(tooClose(SERIES.map((mark) => toRgba(tokenAt(theme, mark)))), label).toEqual([]);
    },
  );

  // A browser that can't derive a color with mod() draws the three past the mark as fixed; with the
  // theme's own accent they must be the very colors the others derive.
  it.each(THEME_MODES)(
    "past the first, are fixed as the theme's accent derives them, in $label",
    ({ name, mode, label }) => {
      const theme = find(
        mount(<Theme name={name} mode={mode} data-testid="theme" />),
        "[data-testid=theme]",
      );
      const apart = SERIES.slice(1).flatMap((mark) => {
        const fixed = toRgba(unconditionalAt(theme, mark));
        const derived = toRgba(tokenAt(theme, mark));
        const off = Math.max(...fixed.map((channel, at) => Math.abs(channel - (derived[at] ?? 0))));
        return off > 1 ? [{ mark, fixed, derived }] : [];
      });
      expect(apart, label).toEqual([]);
      // This Chromium derives them, so the two compared are not the fixed ones twice.
      const fixedHere = SERIES.slice(1).filter(
        (mark) => !tokenAt(theme, mark).startsWith("oklch(from"),
      );
      expect(fixedHere, label).toEqual([]);
    },
  );
});

// A chart over months of a rate, its three series under one value axis, at a density when given.
function Rates({ density }: { density?: ChartDensity }) {
  return (
    <CategoryChart
      label="Approval rate by month"
      categories={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
      series={[
        { key: "approved", label: "Approved", values: [0.62, 0.7, 0.68, 0.75, 0.81, 0.79] },
        { key: "refused", label: "Refused", values: [0.3, 0.22, 0.25, 0.18, 0.12, 0.15] },
        { key: "expired", label: "Expired", values: [0.08, 0.08, 0.07, 0.07, 0.07, 0.06] },
      ]}
      unit="percent"
      density={density}
      layout="points"
      range={[0.81]}
    >
      {() => null}
    </CategoryChart>
  );
}

/** The height of a chart's drawing, and where the lines of its value axis fall, top to bottom. */
async function plotOf(density?: ChartDensity) {
  const host = mountChart(<Rates density={density} />, { width: 640 });
  await measured(host);
  const svg = find(host, "svg[width]");
  const lines = [...svg.querySelectorAll("line")]
    .map((line) => Number(line.getAttribute("y1")))
    .toSorted((a, b) => a - b);
  return { host, height: svg.getBoundingClientRect().height, lines };
}

const gapsOf = (lines: readonly number[]) =>
  lines.slice(1).map((y, index) => y - (lines[index] ?? 0));

describe("a chart's density", () => {
  it("is comfortable unless set: 224 px tall, its value axis's lines few and far apart", async () => {
    const { height, lines } = await plotOf();
    expect(height).toBe(224);
    expect(lines).toHaveLength(3);
    expect(Math.min(...gapsOf(lines))).toBeGreaterThan(80);
  });

  it("is 128 px tall when compact, its lines more and closer, as a small place needs", async () => {
    const comfortable = await plotOf("comfortable");
    const compact = await plotOf("compact");
    expect(compact.height).toBe(128);
    expect(compact.lines.length).toBeGreaterThan(comfortable.lines.length);
    expect(Math.max(...gapsOf(compact.lines))).toBeLessThan(Math.min(...gapsOf(comfortable.lines)));
  });
});

describe("a chart's legend", () => {
  it.each<ChartDensity>(["comfortable", "compact"])(
    "sits 16 px under the drawing, its names centered under it, when %s",
    async (density) => {
      const { host } = await plotOf(density);
      const drawing = find(host, "svg[width]").getBoundingClientRect();
      const legend = find(host, "ul").getBoundingClientRect();
      const names = [...host.querySelectorAll("li")].map((item) => item.getBoundingClientRect());
      const left = Math.min(...names.map((name) => name.left));
      const right = Math.max(...names.map((name) => name.right));
      expect(legend.top - drawing.bottom).toBe(16);
      expect(Math.abs((left + right) / 2 - (drawing.left + drawing.right) / 2)).toBeLessThan(1);
    },
  );
});
