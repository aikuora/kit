import { afterEach, describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Command } from "./index.ts";

afterEach(async () => {
  unmountAll();
  await page.viewport(1280, 800);
});

function Palette() {
  return (
    <Command.Root shortcut="k">
      <Command.SearchTrigger>Search documentation</Command.SearchTrigger>
      <Command.Popup label="Search the documentation" items={["Start", "Theming"]}>
        <Command.Input aria-label="Search the documentation" />
        <Command.List>
          {(found: string) => (
            <Command.Item key={found} value={found}>
              {found}
            </Command.Item>
          )}
        </Command.List>
      </Command.Popup>
    </Command.Root>
  );
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");

describe("Command.SearchTrigger", () => {
  it("is a button named by its placeholder, which shows the shortcut and tells it", () => {
    const host = mount(<Palette />);
    const trigger = find(host, "button");
    expect(trigger.getAttribute("type")).toBe("button");
    expect(trigger.getAttribute("aria-keyshortcuts")).toBe("Meta+K Control+K");
    const keys = find(trigger, "kbd");
    expect(keys.getAttribute("aria-hidden")).toBe("true");
    const caps = [...keys.querySelectorAll(":scope > kbd")].map((cap) => cap.textContent);
    expect(caps).toEqual([expect.stringMatching(/^(⌘Command|Ctrl)$/), "K"]);
    expect(find(trigger, "svg").getAttribute("aria-hidden")).toBe("true");
    expect(trigger.textContent?.startsWith("Search documentation")).toBe(true);
  });

  it("opens the palette by a click, by Enter, and by the shortcut, and gives the focus back", async () => {
    const host = mount(<Palette />);
    const trigger = find(host, "button");
    await userEvent.click(trigger);
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await userEvent.keyboard("{Enter}");
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.poll(dialog).toBeNull();
    trigger.blur();
    await userEvent.keyboard("{Meta>}k{/Meta}");
    await expect.poll(dialog).not.toBeNull();
  });

  it("is drawn as a field, while the palette's own field sits bare on its surface", async () => {
    const host = mount(<Palette />);
    const trigger = find(host, "button");
    expect(getComputedStyle(trigger).borderTopWidth).toBe("1px");
    expect(getComputedStyle(trigger).boxShadow).not.toBe("none");
    await userEvent.click(trigger);
    await expect.poll(dialog).not.toBeNull();
    const input = document.querySelector<HTMLElement>("[role=dialog] input")!;
    const field = getComputedStyle(input.parentElement!);
    expect([field.borderTopWidth, field.boxShadow, field.backgroundColor]).toEqual([
      "0px",
      "none",
      "rgba(0, 0, 0, 0)",
    ]);
    expect(field.borderBottomWidth).toBe("0px");
    await expect.poll(() => document.activeElement).toBe(input);
    expect(field.outlineStyle).toBe("none");
  });

  it("is the magnifier alone on a narrow screen, still named by its placeholder", async () => {
    await page.viewport(390, 844);
    const host = mount(<Palette />);
    const trigger = find(host, "button");
    const box = trigger.getBoundingClientRect();
    expect(Math.round(box.width)).toBe(Math.round(box.height));
    expect(find(trigger, "kbd").getClientRects()).toHaveLength(0);
    expect(trigger.textContent?.startsWith("Search documentation")).toBe(true);
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Palette />
      </Theme>,
    );
    expectAaContrast(find(host, "button"), `the search trigger in ${name}, ${mode}`);
  });
});
