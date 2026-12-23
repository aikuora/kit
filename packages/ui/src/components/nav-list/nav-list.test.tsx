import { useState } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { NavList } from "./index.ts";

afterEach(unmountAll);

const PAGES = ["Start", "Theming", "Button", "Surface", "Facts", "Pill"];

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <NavList.Toggle open={open} aria-controls="pages" onClick={() => setOpen(!open)} />
      <NavList.Root
        id="pages"
        aria-label="Documentation"
        style={{ height: "160px", overflowY: "auto" }}
      >
        <NavList.Group>
          <NavList.Title>Guides</NavList.Title>
          <NavList.List>
            {PAGES.map((name) => (
              <NavList.Item key={name} href={`#${name}`} current={name === "Theming"}>
                {name}
              </NavList.Item>
            ))}
          </NavList.List>
        </NavList.Group>
      </NavList.Root>
    </>
  );
}

const link = (host: HTMLElement, name: string) => find(host, `a[href="#${name}"]`);

describe("NavList", () => {
  it("is a named navigation of links, the visitor's page marked current", () => {
    const host = mount(<Example />);
    expect(find(host, "nav").getAttribute("aria-label")).toBe("Documentation");
    expect(link(host, "Theming").getAttribute("aria-current")).toBe("page");
    expect(link(host, "Start").hasAttribute("aria-current")).toBe(false);
    expect(link(host, "Start").parentElement?.tagName).toBe("LI");
  });

  it("draws a link's focus ring inside its edge, so the scroller clips none, first or last", async () => {
    const host = mount(<Example />);
    const scroller = find(host, "nav");
    for (const name of [PAGES[0], PAGES.at(-1)] as string[]) {
      const target = link(host, name);
      await tabTo(target, 12);
      const ring = focusRingOf(target);
      expect(ring.drawn).toBe(true);
      expect(Number.parseFloat(getComputedStyle(target).outlineOffset)).toBe(-ring.width);
      const box = target.getBoundingClientRect();
      const view = scroller.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(view.top);
      expect(box.bottom).toBeLessThanOrEqual(view.bottom);
      expect(box.left).toBeGreaterThanOrEqual(view.left);
    }
  });

  it("opens its list from the toggle, which says so and shows a cross", async () => {
    const host = mount(<Example />);
    const toggle = find(host, "button");
    expect(toggle.getAttribute("aria-label")).toBe("Menu");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("pages");
    const bars = find(toggle, "svg").innerHTML;
    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(find(toggle, "svg").innerHTML).not.toBe(bars);
    const box = toggle.getBoundingClientRect();
    expect(Math.round(box.width)).toBe(Math.round(box.height));
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Example />
      </Theme>,
    );
    expectAaContrast(find(host, "nav"), `the list of pages in ${name}, ${mode}`);
  });
});
