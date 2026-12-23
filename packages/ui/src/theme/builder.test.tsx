import { afterEach, describe, expect, it } from "vite-plus/test";

import { toRgba } from "../testing/colors.ts";
import { mount, unmountAll } from "../testing/mount.tsx";
import { colorTokenAt, find } from "../testing/read.ts";
import { Theme } from "./index.ts";
import "./builder.css";

afterEach(unmountAll);

describe("a builder's Tailwind utilities, with the package's mapping of the theme", () => {
  function swatches() {
    return mount(
      <Theme name="aikuora" mode="dark" data-testid="outer">
        <div className="bg-surface-1" data-testid="outer-swatch">
          outer
        </div>
        <Theme mode="light" data-testid="inner">
          <div className="bg-surface-1 text-ink" data-testid="inner-swatch">
            inner
          </div>
        </Theme>
        <Theme name="neutral" mode="dark">
          <div className="bg-surface-1" data-testid="neutral-swatch">
            neutral
          </div>
        </Theme>
      </Theme>,
    );
  }

  it("draws bg-surface-1 with the token of the nearest Theme", () => {
    const host = swatches();
    for (const id of ["outer", "inner", "neutral"]) {
      const swatch = find(host, `[data-testid=${id}-swatch]`);
      expect(toRgba(getComputedStyle(swatch).backgroundColor)).toEqual(
        colorTokenAt(swatch, "--ui-surface-1"),
      );
    }
  });

  it("gives a nested Theme its own surface, apart from the one around it", () => {
    const host = swatches();
    const [outer, inner, neutral] = ["outer", "inner", "neutral"].map(
      (id) => getComputedStyle(find(host, `[data-testid=${id}-swatch]`)).backgroundColor,
    );
    expect(new Set([outer, inner, neutral]).size).toBe(3);
  });

  it("maps radius, spacing and fonts too, under names that never meet Tailwind's own", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <div className="rounded-ui-md p-ui-4 font-code" data-testid="box">
          box
        </div>
      </Theme>,
    );
    const style = getComputedStyle(find(host, "[data-testid=box]"));
    expect(style.borderTopLeftRadius).toBe("14px");
    expect(style.paddingLeft).toBe("16px");
    expect(style.fontFamily).toContain("Fragment Mono");
  });
});
