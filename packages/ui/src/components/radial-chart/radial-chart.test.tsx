import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, measured, mountChart, plain } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { RadialChart } from "./index.ts";

afterEach(unmountAll);

const spoken = (element: Element) => plain(element.textContent);

describe("RadialChart", () => {
  it("is a figure named by its label that says its share in the middle, and its value of the total", async () => {
    const host = mountChart(
      <RadialChart.Root label="Goal of the month" value={61} total={100} unit="count" />,
      {
        language: "es",
      },
    );
    await measured(host);
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Goal of the month");
    expect(spoken(figure)).toBe("61 % 61 / 100");
  });

  it("says the share it reached past its total, its ring drawn whole", async () => {
    const host = mountChart(<RadialChart.Root label="Goal" value={112} total={100} unit="count" />);
    await measured(host);
    expect(spoken(find(host, "figcaption"))).toBe("112% 112 / 100");
    const [track, share] = [...host.querySelectorAll("path")];
    expect(share!.getAttribute("d")).toBe(track!.getAttribute("d"));
  });

  it.each(THEME_MODES)(
    "draws its share at 3:1 and its words at AA in $label",
    async ({ name, mode, label }) => {
      const host = mountChart(
        <RadialChart.Root label="Goal" value={61} total={100} unit="count" />,
        {
          name,
          mode,
        },
      );
      await measured(host);
      expectMarksAt3(host, "path:last-of-type", label);
      expectAaContrast(find(host, "figcaption"), label);
    },
  );
});
