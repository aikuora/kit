import { describe, expect, it } from "vite-plus/test";

import { plain } from "../testing/charts.tsx";
import { axisQuantityText, isWhole, quantityText } from "./quantity.ts";

const said = (value: number, unit: "count" | "duration" | "bytes" | "percent", language = "en") =>
  plain(quantityText({ value, unit }, language));

describe("how a quantity is said", () => {
  it("says a count whole to ten thousand and compact past it, grouped as the language groups", () => {
    expect(said(1284, "count")).toBe("1,284");
    expect(said(1284, "count", "es")).toBe("1284");
    expect(said(31_000, "count")).toBe("31K");
  });

  it("says a duration in the largest unit it fills", () => {
    expect(said(0.8, "duration")).toBe("800 ms");
    expect(said(1.4, "duration")).toBe("1.4 sec");
    expect(said(1.4, "duration", "es")).toBe("1,4 s");
    expect(said(180, "duration")).toBe("3 min");
  });

  it("says bytes in the units of the SI and a share as a percent", () => {
    expect(said(412_000, "bytes")).toBe("412 kB");
    expect(said(0.52, "percent")).toBe("52%");
    expect(said(0.52, "percent", "es")).toBe("52 %");
  });

  it("names an axis in one unit, the one its largest value takes", () => {
    const say = axisQuantityText([0, 300, 600], "duration", "en");
    expect([0, 300, 600].map((value) => plain(say(value)))).toEqual(["0 min", "5 min", "10 min"]);
  });

  it("splits only durations and shares", () => {
    expect([isWhole("count"), isWhole("bytes")]).toEqual([true, true]);
    expect([isWhole("duration"), isWhole("percent")]).toEqual([false, false]);
  });
});
