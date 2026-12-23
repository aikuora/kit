import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { AppBar } from "./index.ts";

afterEach(unmountAll);

const SECTIONS = ["Overview", "Activity", "Systems", "Customers", "Rules", "Versions", "Settings"];

function Bar({ name = "aikuora", mode = "dark" as "dark" | "light" }) {
  return (
    <Theme name={name} mode={mode}>
      <AppBar.Root>
        <AppBar.Brand>
          <span>M</span>
          <AppBar.Divider />
          <AppBar.Owner>AndesLab</AppBar.Owner>
          <AppBar.Name>AndesCRM</AppBar.Name>
        </AppBar.Brand>
        <AppBar.Nav aria-label="Sections">
          {SECTIONS.map((section) => (
            <AppBar.Item key={section} href={`#${section}`} current={section === "Systems"}>
              {section}
            </AppBar.Item>
          ))}
        </AppBar.Nav>
        <AppBar.Tools>
          <button type="button">Inbox</button>
        </AppBar.Tools>
      </AppBar.Root>
    </Theme>
  );
}

describe("AppBar", () => {
  it("is the page's header, with a named navigation that marks the section the person is on", () => {
    const host = mount(<Bar />);
    expect(find(host, "header nav[aria-label=Sections]")).toBeTruthy();
    const current = host.querySelectorAll("a[aria-current=page]");
    expect([...current].map((link) => link.textContent)).toEqual(["Systems"]);
  });

  it("underlines the current section in the ink and leaves the others muted", () => {
    const host = mount(<Bar />);
    const [first, current] = [find(host, "a[href='#Overview']"), find(host, "a[aria-current]")];
    expect(getComputedStyle(current, "::after").backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(first, "::after").backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(current).color).not.toBe(getComputedStyle(first).color);
  });

  it("hides the slanted rule and the owner's slash from a screen reader", () => {
    const host = mount(<Bar />);
    const hidden = [...host.querySelectorAll("[aria-hidden=true]")].map((node) => node.textContent);
    expect(hidden).toEqual(["", "/"]);
  });

  it("reaches each section by Tab, and draws its focus ring inside the scrolling row", async () => {
    const host = mount(<Bar />);
    const link = find(host, "a[href='#Overview']");
    await tabTo(link);
    const ring = focusRingOf(link);
    expect(ring.drawn).toBe(true);
    expect(Number.parseFloat(getComputedStyle(link).outlineOffset)).toBeLessThan(0);
  });

  it("puts every section on one line when wide, and on a second line that scrolls when narrow", async () => {
    await page.viewport(1280, 800);
    const wide = mount(<Bar />);
    const brand = find(wide, "header > div > div").getBoundingClientRect();
    const nav = find(wide, "nav").getBoundingClientRect();
    expect(Math.abs(nav.top - brand.top)).toBeLessThan(2);
    unmountAll();
    await page.viewport(390, 800);
    const narrow = mount(<Bar />);
    const navNarrow = find(narrow, "nav");
    expect(navNarrow.getBoundingClientRect().top).toBeGreaterThan(
      find(narrow, "header > div > div").getBoundingClientRect().bottom - 1,
    );
    expect(navNarrow.scrollWidth).toBeGreaterThan(navNarrow.clientWidth);
    expect(getComputedStyle(navNarrow).overflowX).toBe("auto");
    expect(getComputedStyle(find(narrow, "header span.ak\\:max-sm\\:hidden")).display).toBe("none");
    await page.viewport(1280, 800);
  });

  it("follows its own width, not the screen's: in a narrow frame on a wide screen, the sections drop", async () => {
    await page.viewport(1280, 800);
    const host = mount(
      <div style={{ width: 700 }}>
        <Bar />
      </div>,
    );
    const nav = find(host, "nav").getBoundingClientRect();
    expect(nav.top).toBeGreaterThan(
      find(host, "header > div > div").getBoundingClientRect().bottom - 1,
    );
    expect(nav.right).toBeLessThanOrEqual(host.getBoundingClientRect().left + 701);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(<Bar name={name} mode={mode} />);
    expectAaContrast(find(host, "header"), label);
  });
});
