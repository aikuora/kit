import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Count } from "./index.ts";

afterEach(unmountAll);

describe("Count", () => {
  it("shows its number as text, read where it sits", () => {
    expect(find(mount(<Count.Root>2</Count.Root>), "span").textContent).toBe("2");
  });

  it("draws in the accent when it asks for the person, and quiet otherwise", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Count.Root attention>2</Count.Root>
        <Count.Root>14</Count.Root>
      </Theme>,
    );
    const [lit, quiet] = [...host.querySelectorAll("[data-ui-theme] > span")];
    expect(sameColor(getComputedStyle(lit!).backgroundColor, tokenAt(lit!, "--ui-accent"))).toBe(
      true,
    );
    expect(sameColor(getComputedStyle(quiet!).color, tokenAt(quiet!, "--ui-muted"))).toBe(true);
  });

  it.each(THEME_MODES)("has its number at AA contrast in $label", ({ name, mode, label }) => {
    for (const attention of [false, true]) {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Count.Root attention={attention}>2</Count.Root>
        </Theme>,
      );
      expectAaContrast(host, `${attention ? "attention" : "quiet"} in ${label}`);
    }
  });
});
