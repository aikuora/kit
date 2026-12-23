import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { expectMarksAt3, mountChart, tableRows } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { CalendarHeatmap } from "./index.ts";

afterEach(unmountAll);

function November({ language }: { language?: string }) {
  return (
    <CalendarHeatmap.Root
      label={language === "es" ? "Ejecuciones del mes" : "Runs of the month"}
      period={{ from: "2026-11-01", to: "2026-11-30" }}
      days={{ "2026-11-03": 2, "2026-11-20": 5 }}
      unit="count"
      measure={language === "es" ? "Ejecuciones" : "Runs"}
      today="2026-11-25"
    />
  );
}

const daysOf = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>("[data-day]")];

describe("CalendarHeatmap", () => {
  it("lays the days in weeks from the region's first day, those outside the period unseen", () => {
    const days = daysOf(mountChart(<November language="es" />, { language: "es" }));
    // November 1st is a Sunday, so a week that starts on Monday starts on October 26th, unseen.
    expect(days[0]!.dataset.day).toBe("2026-10-26");
    expect(getComputedStyle(days[0]!).visibility).toBe("hidden");
    expect(days[6]!.dataset.day).toBe("2026-11-01");
    expect(getComputedStyle(days[6]!).visibility).toBe("visible");
    expect(days.at(-1)!.dataset.day).toBe("2026-11-30");
  });

  it("starts the weeks on Sunday where the region does", () => {
    const days = daysOf(mountChart(<November />, { language: "en-US" }));
    expect(days[0]!.dataset.day).toBe("2026-11-01");
  });

  it("outlines today, and reads the days that held something and today as a table", () => {
    const host = mountChart(<November language="es" />, { language: "es" });
    const today = find(host, "[data-day='2026-11-25']");
    expect(getComputedStyle(today).outlineStyle).toBe("solid");
    const figure = find(host, "figure");
    expect(figure.getAttribute("aria-label")).toBe("Ejecuciones del mes");
    expect(tableRows(figure)).toEqual([
      ["", "Ejecuciones"],
      ["martes, 3 de noviembre de 2026", "2"],
      ["viernes, 20 de noviembre de 2026", "5"],
      ["miércoles, 25 de noviembre de 2026", "0"],
    ]);
    expect(find(figure, "th[aria-current=date]").textContent).toBe(
      "miércoles, 25 de noviembre de 2026",
    );
  });

  it("names each month over the week it starts in", () => {
    const host = mountChart(
      <CalendarHeatmap.Root
        label="Runs"
        period={{ from: "2026-10-01", to: "2026-11-30" }}
        days={{}}
        unit="count"
        measure="Runs"
        today="2026-11-25"
      />,
      { language: "en" },
    );
    expect(find(host, "figure > div[aria-hidden]").textContent).toBe("OctNov");
  });

  it.each(THEME_MODES)(
    "draws its busy days at 3:1 and its words at AA in $label",
    ({ name, mode, label }) => {
      const host = mountChart(<November />, { name, mode });
      for (const day of ["2026-11-03", "2026-11-20"]) {
        find(host, `[data-day='${day}']`).setAttribute("data-busy", "");
      }
      expectMarksAt3(host, "[data-busy]", label, "background");
      expectAaContrast(find(host, "figure > div[aria-hidden]"), label);
    },
  );
});
