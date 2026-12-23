import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Kbd } from "./index.ts";

afterEach(unmountAll);

/** What a screen reader reads: the text, without what is hidden from it. */
function spoken(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) {
    hidden.remove();
  }
  return copy.textContent ?? "";
}

describe("Kbd", () => {
  it("draws a symbol at the text's own size, larger than the cap's letters, at either size", () => {
    for (const size of ["sm", "md"] as const) {
      const host = mount(
        <Theme name="aikuora" mode="dark">
          <Kbd.Root size={size}>⌘</Kbd.Root>
          <Kbd.Root size={size}>K</Kbd.Root>
        </Theme>,
      );
      const [symbol, letter] = [...host.querySelectorAll("kbd")];
      const glyph = find(symbol!, "[aria-hidden=true]").getBoundingClientRect();
      expect(glyph.height).toBeGreaterThanOrEqual(13);
      expect(
        Number.parseFloat(getComputedStyle(find(symbol!, "[aria-hidden=true]")).fontSize),
      ).toBeGreaterThan(Number.parseFloat(getComputedStyle(letter!).fontSize));
      expect(symbol!.getBoundingClientRect().height).toBe(size === "sm" ? 20 : 24);
    }
  });

  it("draws a key as a kbd, read as it shows when it shows a letter or a word", () => {
    const host = mount(<Kbd.Root>K</Kbd.Root>);
    const key = find(host, "kbd");
    expect(key.textContent).toBe("K");
    expect(spoken(key)).toBe("K");
  });

  it.each([
    ["↵", "Enter"],
    ["⌘", "Command"],
    ["↑", "Up arrow"],
    ["esc", "Escape"],
  ])("reads the symbol %s as %s, the symbol itself hidden from a screen reader", (cap, name) => {
    const host = mount(<Kbd.Root>{cap}</Kbd.Root>);
    const key = find(host, "kbd");
    expect(spoken(key)).toBe(name);
    expect(find(key, "[aria-hidden=true]").textContent).toBe(cap);
  });

  it("takes a spoken name for a symbol it does not know", () => {
    const host = mount(<Kbd.Root label="Fn">🌐</Kbd.Root>);
    expect(spoken(find(host, "kbd"))).toBe("Fn");
  });

  it("draws a combination as a kbd of kbds, side by side", () => {
    const host = mount(
      <Kbd.Group>
        <Kbd.Root>⌘</Kbd.Root>
        <Kbd.Root>K</Kbd.Root>
      </Kbd.Group>,
    );
    const combination = find(host, "kbd");
    expect(combination.querySelectorAll(":scope > kbd")).toHaveLength(2);
    expect(spoken(combination)).toBe("CommandK");
    const [first, second] = [...combination.querySelectorAll(":scope > kbd")].map((cap) =>
      cap.getBoundingClientRect(),
    );
    expect(second!.left).toBeGreaterThan(first!.right);
    expect(second!.top).toBe(first!.top);
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Kbd.Root>K</Kbd.Root>
      </Theme>,
    );
    expectAaContrast(host, `a key in ${label}`);
  });
});
