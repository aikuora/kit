import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, toRgba } from "../../testing/colors.ts";
import { mountChart, plain } from "../../testing/charts.tsx";
import { unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Meter } from "./index.ts";

afterEach(unmountAll);

const meterOf = (host: HTMLElement) => find(host, "[role=meter]");
const shareOf = (host: HTMLElement) => {
  const bar = find(host, "[role=meter] > div > div").getBoundingClientRect().width;
  return bar / find(host, "[role=meter] > div").getBoundingClientRect().width;
};

describe("Meter", () => {
  it("is a meter named by its label, its share used said as a percent in the person's language", () => {
    const host = mountChart(<Meter.Root label="Tokens this month" value={61_000} max={100_000} />, {
      language: "es",
    });
    const meter = meterOf(host);
    expect(meter.getAttribute("aria-valuenow")).toBe("61000");
    expect(meter.getAttribute("aria-valuemax")).toBe("100000");
    expect(plain(meter.getAttribute("aria-valuetext"))).toBe("61 %");
    expect(document.getElementById(meter.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "Tokens this month",
    );
    // The percent drawn at the head's end, which the value text says to a screen reader.
    expect(plain(find(meter, "[aria-hidden=true]").textContent)).toBe("61 %");
  });

  it("says its amounts in the words it is given", () => {
    const host = mountChart(
      <Meter.Root label="Emails today" value={164} max={300} valueText="164 of 300 emails" />,
    );
    expect(meterOf(host).getAttribute("aria-valuetext")).toBe("164 of 300 emails");
  });

  it("fills its track as far as the share used", () => {
    expect(shareOf(mountChart(<Meter.Root label="Emails" value={150} max={300} />))).toBeCloseTo(
      0.5,
      1,
    );
  });

  it("stays full past its limit while its percent goes on", () => {
    const host = mountChart(<Meter.Root label="Emails" value={336} max={300} />);
    expect(shareOf(host)).toBeCloseTo(1, 1);
    expect(meterOf(host).getAttribute("aria-valuetext")).toBe("112%");
  });

  it("is empty at a limit of zero with nothing used, and full once anything is", () => {
    const empty = mountChart(<Meter.Root label="Emails" value={0} max={0} />);
    expect(meterOf(empty).getAttribute("aria-valuetext")).toBe("0%");
    const full = mountChart(<Meter.Root label="Emails" value={3} max={0} />);
    expect(meterOf(full).getAttribute("aria-valuetext")).toBe("100%");
  });

  it.each(THEME_MODES)(
    "draws its bar at 3:1 on its track and its words at AA in $label",
    ({ name, mode, label }) => {
      const host = mountChart(<Meter.Root label="Tokens" value={61} max={100} />, { name, mode });
      const bar = find(host, "[role=meter] > div > div");
      const ratio = contrastRatio(
        toRgba(getComputedStyle(bar).backgroundColor),
        groundOf(bar.parentElement!),
      );
      expect(ratio, label).toBeGreaterThanOrEqual(3);
      expectAaContrast(meterOf(host), label);
    },
  );
});
