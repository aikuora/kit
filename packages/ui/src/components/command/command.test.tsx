import { useState } from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { groundOf, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { colorTokenAt, find, tokenAt } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { Kbd } from "../kbd/index.ts";
import { Command } from "./index.ts";

afterEach(async () => {
  unmountAll();
  await page.viewport(1280, 800);
});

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
            <Kbd.Hint>
              <Kbd.Root size="sm">↵</Kbd.Root> to open
            </Kbd.Hint>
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

/** A palette over as many results as asked, open. */
function Many({ count }: { count: number }): ReactElement {
  const found = Array.from({ length: count }, (_, index) => `Result ${index + 1}`);
  return (
    <Command.Root defaultOpen>
      <Command.Popup label="Search" items={found}>
        <Command.Input aria-label="Search the results" />
        <Command.Empty>Nothing matches.</Command.Empty>
        <Command.List>
          {(result: string) => (
            <Command.Item key={result} value={result}>
              <Command.ItemLabel>{result}</Command.ItemLabel>
              <Command.ItemDetail>Page</Command.ItemDetail>
            </Command.Item>
          )}
        </Command.List>
        <Command.Footer>esc to close</Command.Footer>
      </Command.Popup>
    </Command.Root>
  );
}

const field = () => find(dialog()!, "input").parentElement!;
const list = () => find(dialog()!, "[role=listbox]");
const radius = (element: Element) =>
  Number.parseFloat(getComputedStyle(element).borderTopLeftRadius);
const lit = () => find(dialog()!, "[role=option][data-highlighted]");
const keyShown = (row: Element) => find(row, "svg").getClientRects().length > 0;

describe("the palette's frame", () => {
  it.each([0, 3, 60])("keeps the field's height with %i results", async (count) => {
    mount(<Many count={count} />);
    await expect.poll(dialog).not.toBeNull();
    expect(field().getBoundingClientRect().height).toBe(
      Number.parseFloat(tokenAt(dialog()!, "--ui-control-lg")),
    );
    expect(dialog()!.scrollHeight).toBe(dialog()!.clientHeight);
    expect(list().scrollHeight > list().clientHeight).toBe(count === 60);
  });

  it("holds what is typed at 16 pixels on a phone, so touching it does not zoom", async () => {
    await page.viewport(390, 844);
    mount(<Many count={3} />);
    await expect.poll(dialog).not.toBeNull();
    expect(getComputedStyle(find(dialog()!, "input")).fontSize).toBe("16px");
  });

  it("shows ↵ on the highlighted result alone, after its detail, hidden from a screen reader", async () => {
    mount(<Many count={3} />);
    await expect.poll(() => dialog()?.querySelector("[data-highlighted]")).toBeTruthy();
    await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("combobox");
    const rows = [...dialog()!.querySelectorAll("[role=option]")];
    expect(rows.map(keyShown)).toEqual([true, false, false]);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => rows.map(keyShown)).toEqual([false, true, false]);
    const sign = find(lit(), "svg");
    expect(sign.getAttribute("aria-hidden")).toBe("true");
    const [label, detail] = [...lit().querySelectorAll("span")].map((part) =>
      part.getBoundingClientRect(),
    );
    const key = sign.getBoundingClientRect();
    expect(key.left - detail!.right).toBeCloseTo(12, 0);
    expect(detail!.left).toBeGreaterThan(label!.right + 24);
    expect(lit().textContent).toBe("Result 2Page");
  });

  it.each(THEME_MODES)(
    "follows its corners from the frame to the ground to the row, with no line: $label",
    async ({ name, mode }) => {
      mount(
        <Theme name={name} mode={mode}>
          <Many count={3} />
        </Theme>,
      );
      await expect.poll(() => dialog()?.querySelector("[data-highlighted]")).toBeTruthy();
      const room = list().getBoundingClientRect().left - dialog()!.getBoundingClientRect().left;
      const inner = lit().getBoundingClientRect().left - list().getBoundingClientRect().left;
      expect(radius(lit())).toBeGreaterThan(0);
      expect(radius(list())).toBe(radius(lit()) + inner);
      expect(radius(dialog()!)).toBe(radius(list()) + room);
      expect(groundOf(list())).toEqual(colorTokenAt(list(), "--ui-bg"));
      expect(toRgba(getComputedStyle(field()).backgroundColor)[3]).toBe(0);
      const footer = dialog()!.lastElementChild!;
      for (const part of [field(), list(), footer]) {
        const { borderTopWidth, borderBottomWidth } = getComputedStyle(part);
        expect([borderTopWidth, borderBottomWidth]).toEqual(["0px", "0px"]);
      }
    },
  );
});
