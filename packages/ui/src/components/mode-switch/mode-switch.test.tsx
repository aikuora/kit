import { useState } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import type { ThemeMode } from "../../theme/index.ts";
import { ModeSwitch } from "./index.ts";

afterEach(unmountAll);

function Example({ first = "dark" }: { first?: ThemeMode }) {
  const [mode, setMode] = useState<ThemeMode>(first);
  return (
    <>
      <ModeSwitch.Root mode={mode} onModeChange={setMode} />
      <output>{mode}</output>
    </>
  );
}

const radio = (host: HTMLElement, name: string) => find(host, `[role=radio][aria-label=${name}]`);

describe("ModeSwitch", () => {
  it("is a group of two radio buttons named Mode, the chosen one checked", () => {
    const host = mount(<Example />);
    expect(find(host, "[role=radiogroup]").getAttribute("aria-label")).toBe("Mode");
    expect(radio(host, "Dark").getAttribute("aria-checked")).toBe("true");
    expect(radio(host, "Light").getAttribute("aria-checked")).toBe("false");
    expect(radio(host, "Light").tabIndex).toBe(-1);
  });

  it("is reached with Tab once, and its arrows move the choice and the focus", async () => {
    const host = mount(<Example />);
    await tabTo(radio(host, "Dark"));
    expect(focusRingOf(radio(host, "Dark")).drawn).toBe(true);
    await userEvent.keyboard("{ArrowRight}");
    expect(find(host, "output").textContent).toBe("light");
    expect(document.activeElement).toBe(radio(host, "Light"));
    await userEvent.keyboard("{ArrowRight}");
    expect(find(host, "output").textContent).toBe("dark");
  });

  it("changes with a click", async () => {
    const host = mount(<Example />);
    await userEvent.click(radio(host, "Light"));
    expect(find(host, "output").textContent).toBe("light");
  });

  it.each(THEME_MODES)(
    "lights the chosen glyph apart from the other in $label",
    ({ name, mode }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Example />
        </Theme>,
      );
      const chosen = getComputedStyle(radio(host, "Dark"));
      const other = getComputedStyle(radio(host, "Light"));
      expect(chosen.backgroundColor).not.toBe(other.backgroundColor);
      expect(chosen.color).not.toBe(other.color);
    },
  );
});
