import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { mount } from "../testing/mount.tsx";
import { DocsLayout, usePreview } from "./index.ts";
import type { PreviewOptions } from "./index.ts";

const HEADINGS = [
  { id: "themes", text: "Themes", level: 2 },
  { id: "modes", text: "Modes", level: 2 },
  { id: "dark-first", text: "Dark first", level: 3 },
] as const;

const SECTIONS = [
  {
    title: "Guides",
    links: [
      { label: "Start", href: "/" },
      { label: "Theming", href: "/theming/", headings: HEADINGS },
    ],
  },
];

const PREVIEW: PreviewOptions = {
  themes: [
    { value: "neutral", label: "Neutral" },
    { value: "aikuora", label: "Aikuora" },
  ],
  accents: [
    { value: "", label: "Theme's own", tokens: {} },
    { value: "cobalt", label: "Cobalt blue", tokens: { "--ui-accent": "oklch(0.56 0.2 262)" } },
  ],
};

/** What an example reads: the theme and the accent the header's selector chose. */
function Example() {
  const { theme, tokens } = usePreview();
  return <output data-theme={theme}>{tokens["--ui-accent"] ?? "own"}</output>;
}

/** A page with sections tall enough to scroll through. */
function Theming() {
  return (
    <>
      <h1>Theming page</h1>
      {HEADINGS.map(({ id, text }) => (
        <section key={id} style={{ height: "120vh" }}>
          <h2 id={id}>{text}</h2>
        </section>
      ))}
    </>
  );
}

let unmount: (() => void) | undefined;

/** A phone's width, where the pages' list hides behind the menu button, and a laptop's. */
const NARROW = [390, 844] as const;
const WIDE = [1280, 800] as const;

beforeEach(async () => {
  localStorage.clear();
  await page.viewport(...WIDE);
});
afterEach(() => {
  unmount?.();
  scrollTo(0, 0);
});

async function drawAt(path: string): Promise<HTMLElement> {
  const root = createRootRoute({
    component: () => (
      <DocsLayout brand={{ name: "Docs", href: "/" }} sections={SECTIONS} preview={PREVIEW}>
        <Outlet />
        <Example />
      </DocsLayout>
    ),
  });
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: "/", component: () => <h1>Start page</h1> }),
      createRoute({ getParentRoute: () => root, path: "/theming/", component: Theming }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
    trailingSlash: "always",
  });
  await router.load();
  const mounted = mount(<RouterProvider router={router} />);
  unmount = mounted.unmount;
  return mounted.host;
}

describe("DocsLayout", () => {
  it("draws the page between the shell and a sidebar of every page, marking the current one", async () => {
    const host = await drawAt("/theming/");
    expect(host.querySelector("main h1")?.textContent).toBe("Theming page");
    const sidebar = host.querySelector("nav[aria-label='Documentation']") as HTMLElement;
    expect([...sidebar.querySelectorAll("a")].map((a) => a.textContent)).toEqual([
      "Start",
      "Theming",
    ]);
    expect(sidebar.querySelector("[aria-current='page']")?.textContent).toBe("Theming");
  });

  it("draws in Aikuora's theme, dark until the visitor chooses", async () => {
    const host = await drawAt("/");
    const theme = host.querySelector("[data-ui-theme]");
    expect(theme?.getAttribute("data-ui-theme")).toBe("aikuora");
    expect(theme?.getAttribute("data-ui-mode")).toBe("dark");
  });

  it("changes the mode of the whole page through the header's one control, and keeps the choice", async () => {
    const host = await drawAt("/");
    expect(host.querySelectorAll("header [role='radiogroup']")).toHaveLength(1);
    await userEvent.click(
      host.querySelector("header [role='radio'][aria-label='Light']") as HTMLElement,
    );
    expect(host.querySelector("[data-ui-theme]")?.getAttribute("data-ui-mode")).toBe("light");
    expect(localStorage.getItem("aikuora-docs-mode")).toBe("light");
    await userEvent.click(
      host.querySelector("nav[aria-label='Documentation'] a[href='/theming/']") as HTMLElement,
    );
    expect(host.querySelector("main h1")?.textContent).toBe("Theming page");
    expect(host.querySelector("[data-ui-theme]")?.getAttribute("data-ui-mode")).toBe("light");
  });

  it("draws in the mode a visitor chose on an earlier visit", async () => {
    localStorage.setItem("aikuora-docs-mode", "light");
    const host = await drawAt("/");
    await expect
      .poll(() => host.querySelector("[data-ui-theme]")?.getAttribute("data-ui-mode"))
      .toBe("light");
  });

  it("draws the pages' list as a sidebar on a wide screen, with no menu button", async () => {
    const host = await drawAt("/theming/");
    const sidebar = host.querySelector("nav[aria-label='Documentation']") as HTMLElement;
    expect(getComputedStyle(sidebar).display).not.toBe("none");
    const button = host.querySelector("header button[aria-label='Menu']") as HTMLElement;
    expect(getComputedStyle(button).display).toBe("none");
  });

  it("hides the pages' list on a narrow screen behind the header's menu button, which opens and closes it", async () => {
    await page.viewport(...NARROW);
    const host = await drawAt("/theming/");
    const sidebar = host.querySelector("nav[aria-label='Documentation']") as HTMLElement;
    const button = host.querySelector("header button[aria-label='Menu']") as HTMLElement;
    expect(getComputedStyle(sidebar).display).toBe("none");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(sidebar.id);
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(getComputedStyle(sidebar).display).not.toBe("none");
    await expect.poll(() => document.activeElement?.textContent).toBe("Theming");
    await userEvent.keyboard("{Escape}");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("closes the menu when the visitor follows a link in it", async () => {
    await page.viewport(...NARROW);
    const host = await drawAt("/");
    const button = host.querySelector("header button[aria-label='Menu']") as HTMLElement;
    await userEvent.click(button);
    await userEvent.click(
      host.querySelector("nav[aria-label='Documentation'] a[href='/theming/']") as HTMLElement,
    );
    expect(host.querySelector("main h1")?.textContent).toBe("Theming page");
    await expect.poll(() => button.getAttribute("aria-expanded")).toBe("false");
  });

  it("draws the document's own ground in the mode, so nothing of the browser's shows past the page", async () => {
    const host = await drawAt("/");
    await userEvent.click(
      host.querySelector("header [role='radio'][aria-label='Light']") as HTMLElement,
    );
    expect(document.documentElement.getAttribute("data-ui-mode")).toBe("light");
    await userEvent.click(
      host.querySelector("header [role='radio'][aria-label='Dark']") as HTMLElement,
    );
    expect(document.documentElement.getAttribute("data-ui-mode")).toBe("dark");
  });
});

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");

describe("the search", () => {
  it("opens with Ctrl+K over the pages, finds their headings, and visits the result taken with Enter", async () => {
    const host = await drawAt("/");
    const before = host.querySelector("main h1")!.parentElement!;
    before.setAttribute("tabindex", "-1");
    before.focus();
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).not.toBeNull();
    expect(document.activeElement?.getAttribute("role")).toBe("combobox");
    const options = () =>
      [...document.querySelectorAll("[role=option]")].map((node) => node.textContent);
    expect(options()).toEqual(["Start", "Theming"]);
    await userEvent.keyboard("modes");
    await expect.poll(options).toEqual(["ModesTheming"]);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => host.querySelector("main h1")?.textContent).toBe("Theming page");
    await expect.poll(dialog).toBeNull();
    await expect.poll(() => document.activeElement?.id).toBe("modes");
    expect(document.activeElement?.closest("nav")).toBeNull();
    expect(getComputedStyle(document.activeElement!).outlineStyle).toBe("none");
  });

  it("lists the pages alone until something is typed, then each heading with its page", async () => {
    await drawAt("/");
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).not.toBeNull();
    await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("combobox");
    const options = () =>
      [...document.querySelectorAll("[role=option]")].map((node) => node.textContent);
    expect(options()).toEqual(["Start", "Theming"]);
    await userEvent.keyboard("them");
    await expect
      .poll(options)
      .toEqual(["Theming", "ThemesTheming", "ModesTheming", "Dark firstTheming"]);
    await expect
      .poll(() => document.querySelector("[role=option][data-highlighted]")?.textContent)
      .toBe("Theming");
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
    await expect.poll(options).toEqual(["Start", "Theming"]);
    await userEvent.keyboard("modes{Escape}");
    await expect.poll(dialog).toBeNull();
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).not.toBeNull();
    expect(options()).toEqual(["Start", "Theming"]);
  });

  it("keeps to the pages while the first character is being composed", async () => {
    await drawAt("/");
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("combobox");
    const field = document.activeElement as HTMLInputElement;
    const options = () => document.querySelectorAll("[role=option]").length;
    field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "m");
    field.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    await new Promise(requestAnimationFrame);
    expect(options()).toBe(2);
    field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    await expect.poll(options).toBe(4);
  });

  it("lands a page taken with Enter on its title, never on a link of the pages' list", async () => {
    await drawAt("/");
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(dialog).toBeNull();
    await expect.poll(() => document.activeElement?.textContent).toBe("Theming page");
    const landed = document.activeElement!;
    expect(landed.tagName).toBe("H1");
    expect(landed.closest("nav")).toBeNull();
    expect(landed.getAttribute("tabindex")).toBe("-1");
    expect(getComputedStyle(landed).outlineStyle).toBe("none");
  });

  it("closes on Escape and gives the focus back where it was", async () => {
    const host = await drawAt("/");
    const link = host.querySelector("nav[aria-label='Documentation'] a") as HTMLElement;
    link.focus();
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("opens from the header's field, by a click or by Enter, and the field shows the shortcut", async () => {
    const host = await drawAt("/");
    const button = host.querySelector("header button[aria-keyshortcuts]") as HTMLElement;
    expect(button.textContent).toMatch(/^Search documentation…/);
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Meta+K Control+K");
    expect(button.querySelector("kbd")?.textContent).toMatch(/^(⌘CommandK|CtrlK)$/);
    await userEvent.click(button);
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(button);
    await userEvent.keyboard("{Enter}");
    await expect.poll(dialog).not.toBeNull();
  });
});

describe("the page's index", () => {
  it("lists the page's headings, the third level set in, and marks the section in view", async () => {
    const host = await drawAt("/theming/");
    const index = host.querySelector("nav[aria-label='On this page']") as HTMLElement;
    expect([...index.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
      "#themes",
      "#modes",
      "#dark-first",
    ]);
    const current = () => index.querySelector("[aria-current=location]")?.textContent;
    document.getElementById("modes")!.scrollIntoView();
    await expect.poll(current).toBe("Modes");
    document.getElementById("themes")!.scrollIntoView();
    scrollBy(0, -100);
    await expect.poll(current).toBe("Themes");
  });

  it("is not drawn on a screen narrower than its column", async () => {
    await page.viewport(1100, 800);
    const host = await drawAt("/theming/");
    const index = host.querySelector("nav[aria-label='On this page']") as HTMLElement;
    expect(index.getClientRects()).toHaveLength(0);
  });
});

describe("the page's column", () => {
  it.each([1280, 1440, 1920, 2560])(
    "keeps one reading width at %ipx, centred between the pages' list and the index",
    async (width) => {
      await page.viewport(width, 900);
      const host = await drawAt("/theming/");
      const pages = host.querySelector("nav[aria-label='Documentation']")!.getBoundingClientRect();
      const column = host
        .querySelector("nav[aria-label='Documentation']")!
        .nextElementSibling!.getBoundingClientRect();
      const index = host.querySelector("aside")!.getBoundingClientRect();
      expect(column.width).toBe(736);
      const before = column.left - pages.right;
      const after = index.left - column.right;
      expect(Math.abs(before - after)).toBeLessThanOrEqual(1);
    },
  );
});

describe("the examples' theme and accent", () => {
  const trigger = (host: HTMLElement) =>
    [...host.querySelectorAll<HTMLElement>("header button")].find((node) =>
      node.textContent?.startsWith("Theme and accent"),
    )!;
  const item = (name: string) =>
    [...document.querySelectorAll<HTMLElement>("[role=menuitemradio]")].find(
      (node) => node.textContent === name,
    )!;

  it("draws every example in Aikuora's theme and its own accent until the visitor chooses", async () => {
    const host = await drawAt("/");
    expect(host.querySelector("output")?.getAttribute("data-theme")).toBe("aikuora");
    expect(host.querySelector("output")?.textContent).toBe("own");
    expect(trigger(host).textContent).toBe("Theme and accent: Aikuora, Theme's own");
  });

  it("is chosen from the header's menu, applies to the examples, and is kept for the next visit", async () => {
    let host = await drawAt("/");
    await userEvent.click(trigger(host));
    await expect.poll(() => document.querySelector("[role=menu]")).not.toBeNull();
    await userEvent.click(item("Neutral"));
    await expect
      .poll(() => host.querySelector("output")?.getAttribute("data-theme"))
      .toBe("neutral");
    await userEvent.click(trigger(host));
    await userEvent.click(item("Cobalt blue"));
    await expect.poll(() => host.querySelector("output")?.textContent).toBe("oklch(0.56 0.2 262)");
    expect(JSON.parse(localStorage.getItem("aikuora-docs-preview") ?? "null")).toEqual({
      theme: "neutral",
      accent: "cobalt",
    });
    unmount?.();
    host = await drawAt("/");
    await expect
      .poll(() => host.querySelector("output")?.getAttribute("data-theme"))
      .toBe("neutral");
    expect(trigger(host).textContent).toBe("Theme and accent: Neutral, Cobalt blue");
  });
});
