import { expect } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { contrastRatio, groundOf, over, textContrasts, toRgba } from "./colors.ts";
import type { Rgba } from "./colors.ts";

/** Every text under `root` reaches WCAG AA (4.5:1, or 3:1 for large text) against its ground. */
export function expectAaContrast(root: Element, context: string): void {
  const texts = textContrasts(root);
  expect(texts.length, `${context}: no text was found to measure`).toBeGreaterThan(0);
  const low = texts.filter((text) => text.ratio < text.required);
  expect(low, `${context}: text below AA`).toEqual([]);
}

/** The ring a focused element draws: an outline of a width, a style and a color you can see. */
export function focusRingOf(element: Element): { drawn: boolean; width: number } {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.outlineWidth);
  return { drawn: style.outlineStyle !== "none" && width > 0, width };
}

/** Presses Tab until `element` has focus; the test fails if it is not reached in `limit` presses. */
export async function tabTo(element: Element, limit = 10): Promise<void> {
  for (let press = 0; press < limit; press += 1) {
    await userEvent.tab();
    if (document.activeElement === element) {
      return;
    }
  }
  throw new Error("the keyboard never reached the element");
}

/** The first color a CSS gradient names: the strongest of the light it lays over a surface. */
export function gradientHead(image: string): Rgba | null {
  const color = /(?:rgba?|color|oklch|oklab)\([^)]*\)/.exec(image);
  return color === null ? null : toRgba(color[0]);
}

/** The text of `element` against what lies behind it, the head of its light gradient included. */
export function contrastWithLight(element: Element): { ratio: number; required: number } {
  const style = getComputedStyle(element);
  const base = groundOf(element);
  const head = gradientHead(style.backgroundImage);
  const ground = head === null ? base : over(head, base);
  const large = Number.parseFloat(style.fontSize) >= 24;
  return {
    ratio: contrastRatio(over(toRgba(style.color), ground), ground),
    required: large ? 3 : 4.5,
  };
}
