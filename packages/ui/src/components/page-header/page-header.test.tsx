import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { PageHeader } from "./index.ts";

afterEach(unmountAll);

function Head() {
  return (
    <PageHeader.Root>
      <PageHeader.Eyebrow>Thursday, December 18 · 11:24</PageHeader.Eyebrow>
      <PageHeader.Title>2 things need you.</PageHeader.Title>
      <PageHeader.Lead>Everything else keeps working.</PageHeader.Lead>
      <PageHeader.Actions>
        <button type="button">Review</button>
      </PageHeader.Actions>
    </PageHeader.Root>
  );
}

describe("PageHeader", () => {
  it("names the page with one h1, its eyebrow above and its lead under it", () => {
    const host = mount(<Head />);
    expect(host.querySelectorAll("h1")).toHaveLength(1);
    const eyebrow = find(host, "h1").previousElementSibling!.getBoundingClientRect();
    const [title, lead] = ["h1", "p"].map((selector) =>
      find(host, selector).getBoundingClientRect(),
    );
    expect(eyebrow.bottom).toBeLessThanOrEqual(title!.top + 1);
    expect(title!.bottom).toBeLessThanOrEqual(lead!.top + 1);
  });

  it("sets its actions beside its words when wide and under them when narrow", async () => {
    await page.viewport(1280, 800);
    const wide = mount(<Head />);
    expect(find(wide, "button").getBoundingClientRect().left).toBeGreaterThan(
      find(wide, "h1").getBoundingClientRect().right - 1,
    );
    unmountAll();
    await page.viewport(390, 800);
    const narrow = mount(<Head />);
    expect(find(narrow, "button").getBoundingClientRect().top).toBeGreaterThan(
      find(narrow, "p").getBoundingClientRect().bottom,
    );
    await page.viewport(1280, 800);
  });

  it("draws the title in the display weight, larger than the lead", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Head />
      </Theme>,
    );
    const title = getComputedStyle(find(host, "h1"));
    expect(title.fontWeight).toBe("340");
    expect(Number.parseFloat(title.fontSize)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(find(host, "p")).fontSize),
    );
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Head />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
