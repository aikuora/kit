import { useState } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { Kbd } from "../kbd/index.ts";
import { Command } from "./index.ts";

afterEach(unmountAll);

interface Found {
  value: string;
  label: string;
}

const GROUPS = [
  {
    value: "Pages",
    items: [
      { value: "start", label: "Start" },
      { value: "theming", label: "Theming" },
    ],
  },
  { value: "Components", items: [{ value: "button", label: "Button" }] },
];

function Example() {
  const [open, setOpen] = useState(false);
  const [taken, setTaken] = useState("");
  const take = (found: Found) => {
    setTaken(found.value);
    setOpen(false);
  };
  return (
    <>
      <Command.Root open={open} onOpenChange={setOpen}>
        <Command.Trigger render={<Button.Root />}>Search</Command.Trigger>
        <Command.Popup
          label="Search"
          items={GROUPS}
          itemToStringValue={(found) => (found as Found).label}
        >
          <Command.Input aria-label="Search the pages" placeholder="Search" />
          <Command.Empty>Nothing matches.</Command.Empty>
          <Command.List>
            {(group: (typeof GROUPS)[number]) => (
              <Command.Group key={group.value} items={group.items}>
                <Command.GroupLabel>{group.value}</Command.GroupLabel>
                <Command.Collection>
                  {(found: Found) => (
                    <Command.Item key={found.value} value={found} onClick={() => take(found)}>
                      {found.label}
                    </Command.Item>
                  )}
                </Command.Collection>
              </Command.Group>
            )}
          </Command.List>
          <Command.Footer>
            <Kbd.Root>↵</Kbd.Root> to open
          </Command.Footer>
        </Command.Popup>
      </Command.Root>
      <output>{taken}</output>
    </>
  );
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");
const options = () =>
  [...document.querySelectorAll<HTMLElement>("[role=option]")].map((node) => node.textContent);

async function openFrom(host: HTMLElement): Promise<HTMLElement> {
  const trigger = find(host, "button");
  await userEvent.click(trigger);
  await expect.poll(dialog).not.toBeNull();
  // The field takes the focus a frame after the dialog shows, and a key pressed before is not for it.
  await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("combobox");
  return trigger;
}

describe("Command", () => {
  it("opens as a named dialog with the focus in its search field and every result listed", async () => {
    const host = mount(<Example />);
    await openFrom(host);
    expect(dialog()!.getAttribute("aria-label")).toBe("Search");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Search the pages");
    expect(document.activeElement?.getAttribute("role")).toBe("combobox");
    expect(options()).toEqual(["Start", "Theming", "Button"]);
  });

  it("filters the results as one types, and says when nothing matches", async () => {
    const host = mount(<Example />);
    await openFrom(host);
    await userEvent.keyboard("them");
    await expect.poll(options).toEqual(["Theming"]);
    await userEvent.keyboard("zzz");
    await expect.poll(options).toEqual([]);
    expect(find(dialog()!, "[role=status]").textContent).toContain("Nothing matches.");
  });

  it("takes the result the arrow keys reach with Enter, then closes and gives the focus back", async () => {
    const host = mount(<Example />);
    const trigger = await openFrom(host);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect
      .poll(() => document.querySelector("[role=option][data-highlighted]")?.textContent)
      .toBe("Button");
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => find(host, "output").textContent).toBe("button");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Escape and gives the focus back to what opened it", async () => {
    const host = mount(<Example />);
    const trigger = await openFrom(host);
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each(THEME_MODES)("has its words at AA: $label", async ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Example />
      </Theme>,
    );
    await openFrom(host);
    expectAaContrast(dialog()!, `command palette in ${label}`);
  });
});
