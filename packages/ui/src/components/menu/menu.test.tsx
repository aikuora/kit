import { useState } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { Menu } from "./index.ts";

afterEach(unmountAll);

function Example() {
  const [sort, setSort] = useState("newest");
  return (
    <>
      <Menu.Root>
        <Menu.Trigger render={<Button.Root />}>Sort</Menu.Trigger>
        <Menu.Popup>
          <Menu.Group>
            <Menu.GroupLabel>Sort by</Menu.GroupLabel>
            <Menu.RadioGroup value={sort} onValueChange={setSort}>
              <Menu.RadioItem value="newest">Newest first</Menu.RadioItem>
              <Menu.RadioItem value="oldest">Oldest first</Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Group>
          <Menu.Separator />
          <Menu.Item>Refresh</Menu.Item>
        </Menu.Popup>
      </Menu.Root>
      <output>{sort}</output>
    </>
  );
}

const menu = () => document.querySelector<HTMLElement>("[role=menu]");
const item = (name: string) =>
  [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find(
    (node) => node.textContent === name,
  )!;

describe("Menu", () => {
  it("opens from its button, with its group named and its chosen item checked", async () => {
    const host = mount(<Example />);
    const trigger = find(host, "button");
    await userEvent.click(trigger);
    await expect.poll(menu).not.toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const group = find(menu()!, "[role=group]");
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "Sort by",
    );
    expect(item("Newest first").getAttribute("role")).toBe("menuitemradio");
    expect(item("Newest first").getAttribute("aria-checked")).toBe("true");
    expect(item("Oldest first").getAttribute("aria-checked")).toBe("false");
  });

  it("is chosen from with the arrow keys and Enter, then closes and gives the focus back", async () => {
    const host = mount(<Example />);
    const trigger = find(host, "button");
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(menu).not.toBeNull();
    await expect.poll(() => document.activeElement?.textContent).toBe("Newest first");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(() => find(host, "output").textContent).toBe("oldest");
    await expect.poll(menu).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each(THEME_MODES)(
    "draws in the theme around its button, with its words at AA: $label",
    async ({ name, mode, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Example />
        </Theme>,
      );
      await userEvent.click(find(host, "button"));
      await expect.poll(menu).not.toBeNull();
      const around = menu()!.closest("[data-ui-theme]")!;
      expect(around.getAttribute("data-ui-theme")).toBe(name);
      expect(around.getAttribute("data-ui-mode")).toBe(mode);
      expectAaContrast(menu()!, `menu in ${label}`);
    },
  );
});

describe("Menu's trigger", () => {
  it("shows a chevron hidden from a screen reader, and stays pressed while the menu is open", async () => {
    const host = mount(
      <Menu.Root>
        <Menu.Trigger render={<Button.Root variant="secondary" />}>
          Sort
          <Menu.TriggerIcon />
        </Menu.Trigger>
        <Menu.Popup>
          <Menu.Item>Refresh</Menu.Item>
        </Menu.Popup>
      </Menu.Root>,
    );
    const trigger = find(host, "button");
    expect(find(trigger, "svg").getAttribute("aria-hidden")).toBe("true");
    expect(trigger.textContent).toBe("Sort");
    const resting = getComputedStyle(trigger).backgroundColor;
    await userEvent.click(trigger);
    await expect.poll(menu).not.toBeNull();
    await userEvent.unhover(trigger);
    expect(getComputedStyle(trigger).backgroundColor).not.toBe(resting);
  });
});
