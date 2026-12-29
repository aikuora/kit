import { afterEach, beforeAll, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { fieldSurface } from "../../primitives/field/index.ts";
import { surface } from "../../primitives/surface/index.ts";
import { Theme } from "../../theme/index.ts";
import { Kbd } from "./index.ts";

// What is measured beside words depends on the width of the font's space.
beforeAll(() => document.fonts.load('16px "Hanken Grotesk Variable"'));
afterEach(unmountAll);

/** What a screen reader reads: the text, without what is hidden from it. */
function spoken(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) {
    hidden.remove();
  }
  return copy.textContent ?? "";
}

function middleOf(element: Element): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** Where the words of a node are, without the spaces around them. */
function textBox(node: Node): DOMRect {
  const text = node.nodeType === Node.TEXT_NODE ? node : node.firstChild!;
  const words = text.textContent ?? "";
  const range = document.createRange();
  range.setStart(text, words.length - words.trimStart().length);
  range.setEnd(text, words.trimEnd().length);
  return range.getBoundingClientRect();
}

/** The middle of the ink of `letters`, by the font, on the line where `node` is written. */
function inkMiddle(node: Node, letters: string): number {
  const { font } = getComputedStyle(node.parentElement!);
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = font;
  const metrics = context.measureText(letters);
  const box = textBox(node);
  const line = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
  const baseline = box.top + (box.height - line) / 2 + metrics.fontBoundingBoxAscent;
  return baseline - (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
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
    ["⌘", "Command"],
    ["↑", "Up arrow"],
    ["esc", "Escape"],
  ])("reads the symbol %s as %s, the symbol itself hidden from a screen reader", (cap, name) => {
    const host = mount(<Kbd.Root>{cap}</Kbd.Root>);
    const key = find(host, "kbd");
    expect(spoken(key)).toBe(name);
    expect(find(key, "[aria-hidden=true]").textContent).toBe(cap);
  });

  it.each([
    ["↵", "Enter"],
    ["⌃", "Control"],
  ])("draws %s itself, at the cap's middle whatever the font, and reads it as %s", (cap, name) => {
    const host = mount(<Kbd.Root size="sm">{cap}</Kbd.Root>);
    const key = find(host, "kbd");
    expect(spoken(key)).toBe(name);
    const sign = find(key, "[aria-hidden=true] path");
    expect(middleOf(sign).x).toBeCloseTo(middleOf(key).x, 0);
    expect(Math.abs(middleOf(sign).y - middleOf(key).y)).toBeLessThanOrEqual(1);
  });

  it.each(["K", "Ctrl", "esc", "⌘", "↑", "↓"])("shows %s at the cap's middle", (cap) => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Kbd.Root size="sm">{cap}</Kbd.Root>
        <Kbd.Root size="md">{cap}</Kbd.Root>
      </Theme>,
    );
    for (const key of host.querySelectorAll("kbd")) {
      const shown = (key.querySelector("[aria-hidden=true]") ?? key).firstChild!;
      expect(Math.abs(inkMiddle(shown, cap) - middleOf(key).y)).toBeLessThanOrEqual(1);
    }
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
    expect(second!.left - first!.right).toBeCloseTo(4, 0);
    expect(second!.top).toBe(first!.top);
  });

  it("keeps the same distance from the words in a hint and in a paragraph", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Kbd.Hint style={{ fontSize: 13 }}>
          <Kbd.Root size="sm">↑</Kbd.Root> <Kbd.Root size="sm">↓</Kbd.Root> to move
        </Kbd.Hint>
        <Kbd.Hint style={{ fontSize: 15 }}>
          <Kbd.Group>
            <Kbd.Root>⌘</Kbd.Root>
            <Kbd.Root>K</Kbd.Root>
          </Kbd.Group>{" "}
          to search
        </Kbd.Hint>
        <p style={{ fontFamily: "var(--ui-font-ui)", fontSize: 15 }}>
          <Kbd.Root>K</Kbd.Root> to search
        </p>
        <p style={{ fontFamily: "var(--ui-font-ui)", fontSize: 15 }}>
          <Kbd.Group>
            <Kbd.Root>⌘</Kbd.Root>
            <Kbd.Root>K</Kbd.Root>
          </Kbd.Group>{" "}
          to search
        </p>
      </Theme>,
    );
    const [first, second] = [...find(host, "span").querySelectorAll("kbd")].map((key) =>
      key.getBoundingClientRect(),
    );
    expect(second!.left - first!.right).toBeCloseTo(4, 0);
    const lines = [...host.querySelectorAll("p, span:has(> kbd)")];
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      const keys = [...line.querySelectorAll("kbd")].filter((key) => !key.querySelector("kbd"));
      const words = textBox(line.lastChild!);
      const gap = words.left - keys.at(-1)!.getBoundingClientRect().right;
      expect(Math.abs(gap - 6)).toBeLessThanOrEqual(1.5);
      const middle = middleOf(keys.at(-1)!).y;
      expect(Math.abs(inkMiddle(line.lastChild!, "H") - middle)).toBeLessThanOrEqual(1);
    }
  });

  it.each(THEME_MODES)(
    "is a flat layer told from the page, a card, a field and an overlay in $label",
    ({ name, mode, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <div className="ak:bg-bg">
            <Kbd.Root>K</Kbd.Root>
            {(["base", "raised", "overlay"] as const).map((tone) => (
              <div key={tone} className={surface({ tone })}>
                <Kbd.Root>K</Kbd.Root>
              </div>
            ))}
            <div className={fieldSurface()}>
              <Kbd.Root>K</Kbd.Root>
            </div>
          </div>
        </Theme>,
      );
      for (const key of host.querySelectorAll("kbd")) {
        const behind = groundOf(key.parentElement!);
        const where = `${label}, on ${key.parentElement!.className}`;
        expect(contrastRatio(groundOf(key), behind), where).toBeGreaterThanOrEqual(1.1);
        const { boxShadow, borderTopWidth, outlineStyle } = getComputedStyle(key);
        expect([boxShadow, borderTopWidth, outlineStyle], where).toEqual(["none", "0px", "none"]);
        expectAaContrast(key, where);
      }
    },
  );

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Kbd.Root>K</Kbd.Root>
      </Theme>,
    );
    expectAaContrast(host, `a key in ${label}`);
  });
});
