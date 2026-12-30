import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { BASE, serve } from "./serve.ts";
import type { Served } from "./serve.ts";
import { visit } from "./visit.ts";

const SITE = join(import.meta.dirname, "..", "dist", "client");
const PAGES = [
  "",
  "theming",
  "access-list",
  "action-item",
  "activity-strip",
  "agent-turn",
  "app-bar",
  "approval-card",
  "avatar",
  "bar-chart",
  "breadcrumbs",
  "button",
  "calendar-heatmap",
  "card-layout",
  "chat-message",
  "code-block",
  "code-field",
  "command",
  "comparison-chart",
  "composer",
  "connection-map",
  "count",
  "dialog",
  "disclosure",
  "divider",
  "example",
  "facts",
  "field",
  "flow",
  "focus-layout",
  "frame",
  "funnel-chart",
  "glyphs",
  "heatmap-chart",
  "item-list",
  "kbd",
  "key-card",
  "line-chart",
  "link",
  "locale",
  "menu",
  "meter",
  "mini-chart",
  "mode-switch",
  "nav-list",
  "notice",
  "one-time-secret",
  "page-header",
  "panel",
  "pie-chart",
  "pill",
  "progress-bar",
  "prose",
  "qr-code",
  "quote",
  "radar-chart",
  "radial-chart",
  "reference-table",
  "scatter-chart",
  "scroll-area",
  "segmented-bar",
  "stat",
  "statement",
  "status",
  "steps",
  "surface",
  "swatch",
  "tabs",
  "tag-list",
  "tile",
  "timeline",
  "toc",
  "toggle-group",
  "trail",
  "wordmark",
  "working",
  "showcase",
  "account-pages",
];
/** The pages whose examples open a popup, the role of what it opens, and which example opens it. */
const POPUPS = [
  ["dialog", "dialog", 0],
  ["dialog", "dialog", 1],
  ["dialog", "dialog", 2],
  ["menu", "menu", 0],
  ["command", "dialog", 0],
] as const;
const MODES = ["light", "dark"] as const;
const THEMES = ["Neutral", "Aikuora"] as const;

let served: Served;
let browser: Browser;

beforeAll(async () => {
  served = await serve(SITE);
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser.close();
  await served.close();
});

async function open(
  path: string,
  viewport = { width: 1280, height: 800 },
): Promise<{ page: Page; problems: string[] }> {
  const page = await (await browser.newContext({ viewport })).newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(`error: ${error.message}`));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => {
    if (response.status() >= 400) {
      problems.push(`${response.status()}: ${response.url()}`);
    }
  });
  await visit(page, `${served.origin}${BASE}${path}`);
  return { page, problems };
}

/** Chooses, in the header's selector, the theme or the accent every example draws in. */
async function choose(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /^Theme and accent/ }).click();
  await page.getByRole("menuitemradio", { name, exact: true }).click();
  await expect.poll(() => page.getByRole("menu").count()).toBe(0);
}

/** The live region of each example: the theme its preview draws in. */
const LIVE = "figure [role=tabpanel] > [data-ui-theme]";

async function setMode(page: Page, mode: (typeof MODES)[number]): Promise<void> {
  await page
    .locator("header")
    .getByRole("radiogroup", { name: "Mode", exact: true })
    .getByRole("radio", { name: mode === "dark" ? "Dark" : "Light", exact: true })
    .click();
  await expect
    .poll(() => page.locator("[data-ui-mode]").first().getAttribute("data-ui-mode"))
    .toBe(mode);
}

describe("the built documentation, served under /ui/", () => {
  it.each(PAGES)("loads /ui/%s with every asset, and nothing outside /ui/", async (slug) => {
    const { page, problems } = await open(slug === "" ? "" : `${slug}/`);
    expect(await page.locator("h1").count()).toBe(1);
    expect(problems).toEqual([]);
    expect(served.outside).toEqual([]);
    await page.close();
  });

  it("links every page from the navigation of every page", async () => {
    const { page } = await open("");
    const hrefs = await page
      .locator("nav[aria-label='Documentation'] a")
      .evaluateAll((links) =>
        links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
      );
    expect(hrefs).toEqual(PAGES.map((slug) => `${BASE}${slug === "" ? "" : `${slug}/`}`));
    await page.close();
  });
});

describe("the pages on a phone", () => {
  it.each(PAGES)(
    "draws /ui/%s within the screen's width, its wide blocks scrolling inside",
    async (slug) => {
      const { page } = await open(slug === "" ? "" : `${slug}/`, { width: 390, height: 844 });
      // A chart takes the width it has once the page is alive, a frame or more later.
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      // The last first: an example drawn inside another's preview leaves the page with it.
      for (const tab of (await page.getByRole("tab", { name: "Code" }).all()).reverse()) {
        await tab.click();
      }
      const blocks = await page
        .locator("pre, [role='region']")
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => node.scrollWidth > node.clientWidth)
            .map((node) => [getComputedStyle(node).overflowX, node.getAttribute("tabindex")]),
        );
      expect(blocks.length).toBeGreaterThan(0);
      expect(new Set(blocks.map((block) => block.join(" ")))).toEqual(new Set(["auto 0"]));
      await page.close();
    },
  );
});

describe("the header's mode control", () => {
  it("sets the mode of the shell, the page and every example at once, and keeps it between pages", async () => {
    const { page } = await open("button/");
    for (const mode of MODES) {
      await setMode(page, mode);
      const modes = await page
        .locator("[data-ui-mode]")
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-ui-mode")));
      expect(new Set(modes)).toEqual(new Set([mode]));
      await page.getByRole("link", { name: "Pill" }).click();
      await expect.poll(() => page.locator("h1").textContent()).toBe("Pill");
      expect(await page.locator("[data-ui-mode]").first().getAttribute("data-ui-mode")).toBe(mode);
      await page.goBack();
    }
    await page.close();
  });
});

describe("the header's theme and accent", () => {
  it("draw every example in the theme and the accent chosen, live, and keep them for the next visit", async () => {
    const { page } = await open("button/");
    const themes = () =>
      page.locator(LIVE).evaluateAll((nodes) => nodes.map((node) => node.dataset["uiTheme"]));
    expect(new Set(await themes())).toEqual(new Set(["aikuora"]));
    await choose(page, "Neutral");
    await choose(page, "Cobalt blue");
    expect(new Set(await themes())).toEqual(new Set(["neutral"]));
    const accents = await page
      .locator(LIVE)
      .evaluateAll((nodes) =>
        nodes.map((node) => (node as HTMLElement).style.getPropertyValue("--ui-accent")),
      );
    expect(new Set(accents)).toEqual(new Set(["oklch(0.56 0.20 262)"]));
    await page.reload({ waitUntil: "networkidle" });
    await expect.poll(async () => new Set(await themes())).toEqual(new Set(["neutral"]));
    await page.close();
  });
});

describe("an example's tabs", () => {
  it("show the preview first, and the code with a button that copies it and says so", async () => {
    const { page } = await open("button/");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const example = page.locator("figure").first();
    expect(await example.getByRole("tab", { name: "Preview" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(await example.locator(LIVE.replace("figure ", "")).isVisible()).toBe(true);
    await example.getByRole("tab", { name: "Code" }).click();
    expect(await example.locator("pre").isVisible()).toBe(true);
    await example.getByRole("button", { name: "Copy code" }).click();
    await expect.poll(() => example.getByRole("status").textContent()).toBe("Copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('<Button.Root variant="primary">Approve</Button.Root>');
    await page.close();
  });
});

/** Opens the search with the keyboard, types `words` and takes the first result, which holds them. */
async function searchFor(page: Page, words: string): Promise<void> {
  await page.keyboard.press("Control+k");
  // The field takes the focus a frame after it shows, and a key pressed before is not for it.
  await page.locator("[role=combobox]:focus").waitFor();
  await page.keyboard.type(words);
  await page.locator("[role=option][data-highlighted]", { hasText: words }).waitFor();
  await page.keyboard.press("Enter");
}

describe("the search and the page's index", () => {
  it("finds a section with Ctrl+K and visits it, the index marking it", async () => {
    const { page } = await open("");
    await searchFor(page, "overriding");
    await expect.poll(() => page.locator("h1").textContent()).toBe("Theming");
    const index = page.getByRole("navigation", { name: "On this page" });
    await expect
      .poll(() => index.locator("[aria-current=location]").textContent())
      .toBe("Overriding tokens");
    await page.close();
  });

  it("lands a section taken with Enter on its heading, drawn with no ring, never on a link", async () => {
    const { page } = await open("");
    await searchFor(page, "the section in view");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id))
      .toBe("the-section-in-view");
    expect(await page.evaluate(landed)).toEqual({ tag: "H3", inNav: false, outline: "none" });
    await page.close();
  });

  it("lands a page taken with Enter on its title, never on the first link of the pages' list", async () => {
    const { page } = await open("");
    await searchFor(page, "toc");
    await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe("Toc");
    expect(await page.evaluate(landed)).toEqual({ tag: "H1", inNav: false, outline: "none" });
    await page.close();
  });
});

/** Where the focus is: its element, whether it is in a navigation, and the ring it draws. */
function landed(): { tag: string; inNav: boolean; outline: string } {
  const element = document.activeElement!;
  return {
    tag: element.tagName,
    inNav: element.closest("nav") !== null,
    outline: getComputedStyle(element).outlineStyle,
  };
}

describe("an API table", () => {
  it("sets a short default on one line, its column as wide as it needs", async () => {
    const { page } = await open("toc/");
    const code = page.locator("table td code", { hasText: "'On this page'" });
    const [height, size] = await code.evaluate((node) => [
      node.getBoundingClientRect().height,
      Number.parseFloat(getComputedStyle(node).fontSize),
    ]);
    expect(height).toBeLessThan(size * 2);
    await page.close();
  });
});

describe("the pages' list", () => {
  it("scrolls with no bar on a short screen, fading only where more of it waits", async () => {
    const { page } = await open("button/", { width: 1440, height: 700 });
    const list = page.getByRole("navigation", { name: "Documentation" });
    const read = () =>
      list.evaluate((nav: HTMLElement) => ({
        bar: nav.offsetWidth - nav.clientWidth,
        width: getComputedStyle(nav).scrollbarWidth,
        scrolls: nav.scrollHeight > nav.clientHeight,
        top: nav.hasAttribute("data-overflow-top"),
        bottom: nav.hasAttribute("data-overflow-bottom"),
      }));
    await expect.poll(read).toEqual({
      bar: 0,
      width: "none",
      scrolls: true,
      top: false,
      bottom: true,
    });
    await list.hover();
    await page.mouse.wheel(0, await list.evaluate((nav) => nav.scrollHeight));
    await expect
      .poll(async () => [(await read()).top, (await read()).bottom])
      .toEqual([true, false]);
    await page.close();
  });

  it("keeps the visitor's page in view when the list is longer than the screen", async () => {
    const { page } = await open("showcase/", {
      width: 1440,
      height: 700,
    });
    const current = page
      .getByRole("navigation", { name: "Documentation" })
      .locator("[aria-current=page]");
    await expect
      .poll(() =>
        current.evaluate((link) => {
          const nav = link.closest("nav")!.getBoundingClientRect();
          const box = link.getBoundingClientRect();
          return box.top >= nav.top && box.bottom <= nav.bottom;
        }),
      )
      .toBe(true);
    await page.close();
  });

  it("draws a focused link's ring whole, inside the list's scroller, first link and last", async () => {
    const { page } = await open("button/", { width: 1280, height: 600 });
    const links = page.getByRole("navigation", { name: "Documentation" }).getByRole("link");
    const presses = (await links.count()) + 20;
    for (const name of ["Start", "Approval page"]) {
      for (let press = 0; press < presses; press += 1) {
        await page.keyboard.press("Tab");
        if ((await page.evaluate(() => document.activeElement?.textContent)) === name) {
          break;
        }
      }
      const ring = await links.getByText(name, { exact: true }).evaluate((link) => {
        const style = getComputedStyle(link);
        const box = link.getBoundingClientRect();
        const view = link.closest("nav")!.getBoundingClientRect();
        return {
          drawn: style.outlineStyle !== "none",
          inside: Number.parseFloat(style.outlineOffset) <= -Number.parseFloat(style.outlineWidth),
          within: box.top >= view.top && box.bottom <= view.bottom && box.left >= view.left,
        };
      });
      expect(ring, name).toEqual({ drawn: true, inside: true, within: true });
    }
    await page.close();
  });
});

/** Scans each search field of a page at rest, under the pointer and focused. */
async function scanFields(page: Page, where: string): Promise<string[]> {
  const violations: string[] = [];
  const fields = page.locator("button[aria-keyshortcuts]");
  for (let index = 0; index < (await fields.count()); index += 1) {
    const field = fields.nth(index);
    await field.scrollIntoViewIfNeeded();
    for (const state of ["rest", "hover", "focus"] as const) {
      await (state === "hover" ? field.hover() : state === "focus" ? field.focus() : undefined);
      const result = await new AxeBuilder({ page }).include("button[aria-keyshortcuts]").analyze();
      violations.push(...found(result, `${where} #${index} ${state}`));
    }
  }
  return violations;
}

describe("the search field, in each of its states", () => {
  it("finds no violation at rest, under the pointer, focused and collapsed, in both modes", async () => {
    const violations: string[] = [];
    for (const width of [1280, 390]) {
      const { page } = await open("command/", { width, height: 800 });
      for (const mode of MODES) {
        await setMode(page, mode);
        violations.push(...(await scanFields(page, `${width}px ${mode}`)));
      }
      await page.close();
    }
    expect(violations).toEqual([]);
  });
});

/** Scans each field's control of a page at rest, under the pointer and focused. */
async function scanControls(page: Page, where: string): Promise<string[]> {
  const violations: string[] = [];
  const controls = page.locator(`${LIVE} :is(input, textarea):not([disabled])`);
  for (let index = 0; index < (await controls.count()); index += 1) {
    const control = controls.nth(index);
    await control.scrollIntoViewIfNeeded();
    for (const state of ["rest", "hover", "focus"] as const) {
      await (state === "hover" ? control.hover() : state === "focus" ? control.focus() : undefined);
      const result = await new AxeBuilder({ page }).include(LIVE).analyze();
      violations.push(...found(result, `${where} #${index} ${state}`));
    }
  }
  return violations;
}

describe("a field, in each of its states", () => {
  it.each(["field", "composer"])(
    "finds no violation on /ui/%s/ at rest, under the pointer and focused, in both themes and both modes",
    async (slug) => {
      const { page } = await open(`${slug}/`);
      const violations: string[] = [];
      for (const mode of MODES) {
        await setMode(page, mode);
        for (const theme of THEMES) {
          await choose(page, theme);
          violations.push(...(await scanControls(page, `${theme}, ${mode}`)));
        }
      }
      expect(violations).toEqual([]);
      await page.close();
    },
  );
});

/** What a scan found, one line per element. */
function found(result: Awaited<ReturnType<AxeBuilder["analyze"]>>, where: string): string[] {
  return result.violations.flatMap((rule) =>
    rule.nodes.map((node) => `${where}: ${rule.id} ${node.target}`),
  );
}

/**
 * A scan of a page without the pages it shows in a window: each of those is a document of its own,
 * whose `main` axe would count with this one's, and the screens' tests scan it whole.
 */
const scan = (page: Page) => new AxeBuilder({ page }).exclude("iframe");

describe("the accessibility scan, over every example", () => {
  it.each(PAGES)("finds no violation on /ui/%s in both themes and both modes", async (slug) => {
    const { page } = await open(slug === "" ? "" : `${slug}/`);
    const examples = page.locator("figure");
    const violations: string[] = [];
    for (const mode of MODES) {
      await setMode(page, mode);
      for (const theme of THEMES) {
        await choose(page, theme);
        const scopes = (await examples.count()) === 0 ? "body" : LIVE;
        const result = await scan(page).include(scopes).analyze();
        violations.push(...found(result, `${slug} ${theme}, ${mode}`));
      }
      const whole = await scan(page).analyze();
      violations.push(...found(whole, `${slug} the whole page, ${mode}`));
    }
    expect(violations).toEqual([]);
    await page.close();
  });
});

describe("the accessibility scan, over every popup an example opens", () => {
  it.each(POPUPS)(
    "finds no violation in the open popup of /ui/%s/ (%s of example %i) in both themes and modes",
    async (slug, role, example) => {
      const { page } = await open(`${slug}/`);
      const violations: string[] = [];
      for (const mode of MODES) {
        await setMode(page, mode);
        for (const theme of THEMES) {
          await choose(page, theme);
          await page.locator(LIVE).nth(example).getByRole("button").first().click();
          // Past its first frame, in which it is drawn unseen and a scan would skip its words.
          await page.locator(`[role=${role}]:not([data-starting-style])`).waitFor();
          const result = await scan(page).include(`[role=${role}]`).analyze();
          violations.push(...found(result, `${slug} ${theme}, ${mode}`));
          await page.keyboard.press("Escape");
          await expect.poll(() => page.getByRole(role).count()).toBe(0);
        }
      }
      expect(violations).toEqual([]);
      await page.close();
    },
  );
});
