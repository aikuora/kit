import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { ActionItem } from "./index.ts";

afterEach(unmountAll);

function Item({ stacked = false, done = false }) {
  return (
    <ActionItem.Root stacked={stacked} done={done}>
      <ActionItem.Media>
        <span>C</span>
      </ActionItem.Media>
      <ActionItem.Content>
        <ActionItem.Title>Book meetings in Calendar?</ActionItem.Title>
        <ActionItem.Description>Version 4 asks for one new action.</ActionItem.Description>
        <ActionItem.Context>
          <span>Systems</span>
          <span>Calendar</span>
          <span>New in version 4 · 11:20</span>
        </ActionItem.Context>
      </ActionItem.Content>
      <ActionItem.Actions>
        <button type="button">Review</button>
      </ActionItem.Actions>
    </ActionItem.Root>
  );
}

const box = (host: HTMLElement, selector: string) => find(host, selector).getBoundingClientRect();

describe("ActionItem", () => {
  it("is an article named by its heading, with its one action drawn once", () => {
    const host = mount(<Item />);
    expect(find(host, "article h3").textContent).toBe("Book meetings in Calendar?");
    expect(host.querySelectorAll("button")).toHaveLength(1);
  });

  it("draws a chevron between each two places of its context, hidden from a screen reader", () => {
    const host = mount(<Item />);
    const chevrons = host.querySelectorAll("svg");
    expect(chevrons).toHaveLength(2);
    expect([...chevrons].every((svg) => svg.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("sets its action beside the words when wide, and under them on a phone or when stacked", async () => {
    await page.viewport(1280, 800);
    const wide = mount(<Item />);
    expect(box(wide, "button").left).toBeGreaterThan(box(wide, "p").right - 1);
    const stacked = mount(<Item stacked />);
    expect(box(stacked, "button").top).toBeGreaterThan(box(stacked, "h3").bottom);
    unmountAll();
    await page.viewport(390, 800);
    const narrow = mount(<Item />);
    expect(box(narrow, "button").top).toBeGreaterThan(box(narrow, "p").bottom);
    expect(box(narrow, "button").left).toBeCloseTo(box(narrow, "h3").left, 0);
    await page.viewport(1280, 800);
  });

  it("draws a done item quieter: its title muted and its media faded", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Item />
        <Item done />
      </Theme>,
    );
    const [open, done] = [...host.querySelectorAll("article")];
    expect(getComputedStyle(find(done!, "h3")).color).not.toBe(
      getComputedStyle(find(open!, "h3")).color,
    );
    expect(Number(getComputedStyle(done!.firstElementChild!).opacity)).toBeLessThan(1);
  });

  it("takes another heading level through render", () => {
    const host = mount(<ActionItem.Title render={<h2 />}>HubSpot has no key</ActionItem.Title>);
    expect(find(host, "h2").textContent).toBe("HubSpot has no key");
  });

  it.each(THEME_MODES.flatMap((theme) => [false, true].map((done) => ({ ...theme, done }))))(
    "has its words at AA contrast, done: $done, in $label",
    ({ name, mode, done, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Item done={done} />
        </Theme>,
      );
      expectAaContrast(host, label);
    },
  );
});
