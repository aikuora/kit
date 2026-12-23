import { join } from "node:path";

import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { contrastRatio, tooClose } from "../../src/testing/vision.ts";
import type { Rgba } from "../../src/testing/vision.ts";
import { PREVIEW } from "../src/accents.ts";
import { BASE, serve } from "./serve.ts";
import type { Served } from "./serve.ts";

const SITE = join(import.meta.dirname, "..", "dist", "client");
const MODES = ["light", "dark"] as const;
const SERIES = ["--ui-chart-1", "--ui-chart-2", "--ui-chart-3", "--ui-chart-4"];
// The grounds a chart sits on: the page, a panel and a raised panel.
const GROUNDS = ["--ui-bg", "--ui-surface-1", "--ui-surface-2"];

let served: Served;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  served = await serve(SITE);
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.goto(`${served.origin}${BASE}line-chart/`, { waitUntil: "networkidle" });
});

afterAll(async () => {
  await browser.close();
  await served.close();
});

/**
 * The colors `names` draw in, as the page's Chromium draws them, inside a theme in a mode with
 * `tokens` set over it, as an example of the documentation draws in the header's choice.
 */
async function colorsIn(
  theme: string,
  mode: string,
  tokens: Readonly<Record<string, string | undefined>>,
  names: readonly string[],
): Promise<Rgba[]> {
  return page.evaluate(
    ({ theme, mode, tokens, names }) => {
      const holder = document.createElement("div");
      holder.dataset["uiTheme"] = theme;
      holder.dataset["uiMode"] = mode;
      for (const [name, value] of Object.entries(tokens)) {
        holder.style.setProperty(name, value ?? "");
      }
      document.body.append(holder);
      const canvas = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true });
      const colors = names.map((name) => {
        canvas!.clearRect(0, 0, 1, 1);
        canvas!.fillStyle = getComputedStyle(holder).getPropertyValue(name);
        canvas!.fillRect(0, 0, 1, 1);
        const [red = 0, green = 0, blue = 0, alpha = 0] = canvas!.getImageData(0, 0, 1, 1).data;
        return [red, green, blue, alpha / 255] as const;
      });
      holder.remove();
      return colors;
    },
    { theme, mode, tokens, names },
  );
}

// Every theme in each mode, with the theme's own accent and each accent the header offers.
const CASES = PREVIEW.themes.flatMap((theme) =>
  MODES.flatMap((mode) =>
    PREVIEW.accents.map((accent) => ({
      label: `${theme.label}, ${mode}, ${accent.label}`,
      theme: theme.value,
      mode,
      tokens: accent.tokens,
    })),
  ),
);

describe("the colors of a chart's series, with every accent the header offers", () => {
  it.each(CASES)(
    "stay apart from one another, also as each dichromat sees them: $label",
    async ({ label, theme, mode, tokens }) => {
      const series = await colorsIn(theme, mode, tokens, SERIES);
      expect(tooClose(series), label).toEqual([]);
    },
  );

  // The first is the accent's own mark, whose contrast is the accent's; the other three turn its
  // hue at a lightness the theme sets, and stand at 3:1 on every ground with each of these accents.
  it.each(CASES)(
    "stand at 3:1 or more on every ground past the first: $label",
    async ({ label, theme, mode, tokens }) => {
      const [, ...others] = await colorsIn(theme, mode, tokens, SERIES);
      const grounds = await colorsIn(theme, mode, tokens, GROUNDS);
      const low = others.flatMap((color, index) =>
        grounds
          .map((ground, at) => ({
            series: index + 2,
            ground: GROUNDS[at],
            ratio: contrastRatio(color, ground),
          }))
          .filter(({ ratio }) => ratio < 3),
      );
      expect(low, label).toEqual([]);
    },
  );
});
