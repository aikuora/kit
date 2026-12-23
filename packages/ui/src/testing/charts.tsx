import type { ReactElement } from "react";
import { expect } from "vite-plus/test";

import { Locale } from "../locale/index.ts";
import { Theme } from "../theme/index.ts";
import type { ThemeMode } from "../theme/index.ts";
import { contrastRatio, groundOf, over, toRgba } from "./colors.ts";
import { mount } from "./mount.tsx";

/** Draws `element` in a locale, `width` pixels wide, in a theme and a mode when they are given. */
export function mountChart(
  element: ReactElement,
  {
    width = 520,
    name,
    mode,
    language = "en",
  }: { width?: number; name?: string; mode?: ThemeMode; language?: string } = {},
): HTMLElement {
  const sized = <div style={{ width }}>{element}</div>;
  const spoken = <Locale language={language}>{sized}</Locale>;
  return mount(
    name === undefined ? (
      spoken
    ) : (
      <Theme name={name} mode={mode}>
        {spoken}
      </Theme>
    ),
  );
}

/**
 * A text as a person reads it, its no-break spaces, which `Intl` puts between a figure and its unit,
 * as plain ones.
 */
export function plain(text: string | null | undefined): string {
  return (text ?? "").replaceAll(/[\u00a0\u202f]/gu, " ");
}

/** The rows of the tables under `root`, each as the text of its cells. */
export function tableRows(root: Element): string[][] {
  return [...root.querySelectorAll("table tr")].map((row) =>
    [...row.children].map((cell) => plain(cell.textContent)),
  );
}

/** A mark's fill, or its stroke, against what lies behind it. */
export function fillContrast(mark: Element, paint: "fill" | "stroke" = "fill"): number {
  const ground = groundOf(mark);
  return contrastRatio(over(toRgba(getComputedStyle(mark)[paint]), ground), ground);
}

/** A block's fill against what lies behind its parent. */
export function backgroundContrast(block: Element): number {
  const ground = groundOf(block.parentElement ?? block);
  return contrastRatio(over(toRgba(getComputedStyle(block).backgroundColor), ground), ground);
}

/**
 * Every mark under `root` matching `selector` stands at 3:1 or more on its ground, by its fill or,
 * for a line, its stroke; an HTML block by its background.
 */
export function expectMarksAt3(
  root: Element,
  selector: string,
  context: string,
  paint: "fill" | "stroke" | "background" = "fill",
): void {
  const marks = [...root.querySelectorAll(selector)];
  expect(marks.length, `${context}: no mark was found to measure`).toBeGreaterThan(0);
  const ratioOf = (mark: Element) =>
    paint === "background" ? backgroundContrast(mark) : fillContrast(mark, paint);
  const low = marks.map(ratioOf).filter((ratio) => ratio < 3);
  expect(low, `${context}: marks below 3:1`).toEqual([]);
}

/** Every text an SVG under `root` draws reaches 4.5:1 on its ground, measured by its fill. */
export function expectSvgTextAa(root: Element, context: string): void {
  const texts = [...root.querySelectorAll("svg text")].filter(
    (text) => (text.textContent ?? "").trim() !== "",
  );
  expect(texts.length, `${context}: no drawn text was found to measure`).toBeGreaterThan(0);
  const low = texts
    .map((text) => ({ text: text.textContent, ratio: fillContrast(text) }))
    .filter(({ ratio }) => ratio < 4.5);
  expect(low, `${context}: drawn text below AA`).toEqual([]);
}

/** Waits until the chart under `root` has measured its room, so what it draws is laid out. */
export async function measured(root: Element): Promise<void> {
  await expect
    .poll(() => {
      const svg = root.querySelector("svg[width]");
      return svg === null ? 0 : Number(svg.getAttribute("width"));
    })
    .not.toBe(480);
}
