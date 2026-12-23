import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Frame } from "./index.ts";

afterEach(unmountAll);

function page() {
  return (
    <Frame.Root>
      <Frame.Header>
        <Frame.Logo>
          <svg
            data-testid="logo"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            role="img"
            aria-label="Notes"
          >
            <rect width="24" height="24" fill="currentColor" />
          </svg>
        </Frame.Logo>
        Approve a change
      </Frame.Header>
      <Frame.Content>The notes service asks to write to /srv/notes.</Frame.Content>
    </Frame.Root>
  );
}

describe("Frame", () => {
  it("is a header with a logo slot above the main content", () => {
    const host = mount(page());
    expect(find(host, "header > div [data-testid=logo]")).toBeTruthy();
    expect(find(host, "main").textContent).toContain("asks to write");
  });

  it("draws whatever is placed in the logo slot, at its own size", () => {
    const logo = find(mount(page()), "[data-testid=logo]").getBoundingClientRect();
    expect([logo.width, logo.height]).toEqual([24, 24]);
  });

  it("draws the logo in the theme's ink", () => {
    const host = mount(
      <Theme name="aikuora" mode="light">
        {page()}
      </Theme>,
    );
    expect(getComputedStyle(find(host, "[data-testid=logo]")).color).toBe(
      getComputedStyle(find(host, "main")).color,
    );
  });

  it("draws another element through render on every part", () => {
    const host = mount(
      <Frame.Root render={<div data-testid="root" />}>
        <Frame.Header render={<nav />}>
          <Frame.Logo render={<a href="/" />}>Home</Frame.Logo>
        </Frame.Header>
        <Frame.Content render={<section />}>Body</Frame.Content>
      </Frame.Root>,
    );
    expect(find(host, "[data-testid=root] > nav > a[href='/']")).toBeTruthy();
    expect(find(host, "[data-testid=root] > section")).toBeTruthy();
  });

  it("centers its content at the theme's page width", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {page()}
      </Theme>,
    );
    expect(find(host, "main").getBoundingClientRect().width).toBeLessThanOrEqual(720);
  });

  it.each(THEME_MODES)("has text at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {page()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});

describe("Frame's brand and links", () => {
  function header() {
    return (
      <Frame.Header>
        <Frame.Brand href="/">
          <span>Logo</span>
          <Frame.Name beside>UI</Frame.Name>
        </Frame.Brand>
        <Frame.Link href="/docs/" current>
          Docs
        </Frame.Link>
        <Frame.Link href="/blog/">Blog</Frame.Link>
      </Frame.Header>
    );
  }

  it("draws the brand as one link home, the name beside the logo quieter than a name alone", () => {
    const beside = mount(header());
    const alone = mount(<Frame.Name>Notes</Frame.Name>);
    const brand = find(beside, "a[href='/']");
    expect(getComputedStyle(brand).alignItems).toBe("baseline");
    const name = getComputedStyle(find(brand, "span:last-child"));
    expect(name.fontSize).not.toBe(getComputedStyle(find(alone, "span")).fontSize);
  });

  it("marks the current link and rings the brand and the links for the keyboard", async () => {
    const host = mount(header());
    expect(find(host, "a[href='/docs/']").getAttribute("aria-current")).toBe("page");
    expect(find(host, "a[href='/blog/']").hasAttribute("aria-current")).toBe(false);
    for (const href of ["/", "/docs/"]) {
      const link = find(host, `a[href='${href}']`);
      await tabTo(link);
      expect(focusRingOf(link).drawn).toBe(true);
    }
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {header()}
      </Theme>,
    );
    expectAaContrast(host, `the header's brand and links in ${label}`);
  });
});
