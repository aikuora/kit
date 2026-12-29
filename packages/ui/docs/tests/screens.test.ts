import { readFileSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { BASE, serve } from "./serve.ts";
import type { Served } from "./serve.ts";

const DOCS = join(import.meta.dirname, "..");
const SCREENS = [
  "sign-up",
  "second-factor",
  "authenticator-app",
  "recovery-codes",
  "open-session",
] as const;
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;
const LOOKS = [
  { theme: "neutral", mode: "light" },
  { theme: "neutral", mode: "dark" },
  { theme: "aikuora", mode: "light" },
  { theme: "aikuora", mode: "dark" },
] as const;

let served: Served;
let browser: Browser;

beforeAll(async () => {
  served = await serve(join(DOCS, "dist", "client"));
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser.close();
  await served.close();
});

async function open(
  path: string,
  viewport: { width: number; height: number } = WIDTHS[0],
): Promise<Page> {
  const page = await (await browser.newContext({ viewport })).newPage();
  await page.goto(`${served.origin}${BASE}${path}`, { waitUntil: "networkidle" });
  // A color a scan reads must have arrived, so none is read in the middle of a transition.
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  return page;
}

describe("the screens of an account", () => {
  it("are drawn with the package alone: no class and no style of their own", () => {
    const source = ["examples.tsx", "page.tsx", "sessions.tsx"]
      .map((file) => readFileSync(join(DOCS, "account-pages", file), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/className|style=/);
    const from = [...source.matchAll(/ from "([^"]+)"/g)].map(([, name]) => name);
    expect(new Set(from.filter((name) => !name?.startsWith("./")))).toEqual(
      new Set(["@aikuora/ui", "@aikuora/ui/themes/aikuora", "react"]),
    );
  });

  describe.each(SCREENS)("%s", (name) => {
    it.each(WIDTHS)("fits a window $width pixels wide", async (viewport) => {
      const page = await open(`screens/${name}/`, viewport);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      expect(await page.locator("h1").count()).toBe(1);
      expect(await page.locator("nav").count()).toBe(0);
      await page.close();
    });

    it.each(LOOKS)("has no violation axe finds in $theme, $mode", async ({ theme, mode }) => {
      const page = await open(`screens/${name}/?theme=${theme}&mode=${mode}`);
      const drawn = page.locator("body [data-ui-theme]").first();
      await expect.poll(() => drawn.getAttribute("data-ui-mode")).toBe(mode);
      expect(await drawn.getAttribute("data-ui-theme")).toBe(theme);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      await page.close();
    });
  });

  it("say that a session was closed, and give what says it the focus", async () => {
    const page = await open("screens/open-session/");
    await page.getByRole("button", { name: "Close the session of Safari on iPhone" }).click();
    expect(await page.getByRole("listitem").count()).toBe(2);
    const said = page.getByRole("status");
    expect(await said.textContent()).toBe("The session of Safari on iPhone was closed.");
    expect(await said.evaluate((node) => node === document.activeElement)).toBe(true);
    expect(await said.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("none");
    await page.getByRole("button", { name: "Close the others" }).click();
    expect(await page.getByRole("listitem").count()).toBe(1);
    expect(await page.getByRole("button", { name: "Close the others" }).count()).toBe(0);
    await page.close();
  });

  it("are drawn on their page in the mode, the theme and the accent of the header", async () => {
    const page = await open("account-pages/");
    const first = page.frameLocator("iframe").first().locator("body [data-ui-theme]").first();
    await expect.poll(() => first.getAttribute("data-ui-mode")).toBe("dark");
    await page.locator("header").getByRole("radio", { name: "Light", exact: true }).click();
    await expect.poll(() => first.getAttribute("data-ui-mode")).toBe("light");
    await page.getByRole("button", { name: /^Theme and accent/ }).click();
    await page.getByRole("menuitemradio", { name: "Cobalt blue", exact: true }).click();
    const accent = () =>
      first.evaluate((node) => (node as HTMLElement).style.getPropertyValue("--ui-accent"));
    await expect.poll(accent).toBe("oklch(0.56 0.20 262)");
    await page.close();
  });
});
