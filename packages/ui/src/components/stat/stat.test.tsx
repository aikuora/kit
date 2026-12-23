import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Stat } from "./index.ts";

afterEach(unmountAll);

function Systems() {
  return (
    <Stat.Root>
      <Stat.Label>Systems</Stat.Label>
      <Stat.Value>
        3<Stat.Unit>of 3 fully live</Stat.Unit>
      </Stat.Value>
      <Stat.Detail>Last 14 days</Stat.Detail>
    </Stat.Root>
  );
}

describe("Stat", () => {
  it("reads as its label, its figure with what it counts, and what explains it, in order", () => {
    expect(find(mount(<Systems />), "div").textContent).toBe("Systems3of 3 fully liveLast 14 days");
  });

  it("draws the figure large and its unit at the body's size beside it", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Systems />
      </Theme>,
    );
    const [label, value] = [...host.querySelectorAll("[data-ui-theme] > div > span")];
    const unit = find(value!, "span");
    expect(Number.parseFloat(getComputedStyle(value!).fontSize)).toBe(28);
    expect(Number.parseFloat(getComputedStyle(unit).fontSize)).toBe(15);
    expect(Number.parseFloat(getComputedStyle(label!).fontSize)).toBeLessThan(15);
  });

  it("draws another element through render", () => {
    const host = mount(
      <Stat.Root render={<section />}>
        <Stat.Value render={<strong />}>232</Stat.Value>
      </Stat.Root>,
    );
    expect(find(host, "section > strong").textContent).toBe("232");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Systems />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
