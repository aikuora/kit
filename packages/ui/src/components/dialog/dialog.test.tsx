import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { Dialog } from "./index.ts";

afterEach(unmountAll);

function Example() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button.Root />}>Reject the change</Dialog.Trigger>
      <Dialog.Popup>
        <Dialog.Title>Reject this change?</Dialog.Title>
        <Dialog.Description>The effect will not run.</Dialog.Description>
        <Dialog.Footer>
          <Dialog.Close render={<Button.Root variant="ghost" />}>Keep it</Dialog.Close>
          <Button.Root variant="primary">Reject</Button.Root>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");

describe("Dialog", () => {
  it("opens from its trigger as a dialog named by its title and described, with the focus in it", async () => {
    const host = mount(<Example />);
    await userEvent.click(find(host, "button"));
    await expect.poll(dialog).not.toBeNull();
    const box = dialog()!;
    expect(document.getElementById(box.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "Reject this change?",
    );
    expect(document.getElementById(box.getAttribute("aria-describedby")!)?.textContent).toBe(
      "The effect will not run.",
    );
    await expect.poll(() => box.contains(document.activeElement)).toBe(true);
  });

  it("closes on Escape and gives the focus back to its trigger", async () => {
    const host = mount(<Example />);
    const trigger = find(host, "button");
    await userEvent.click(trigger);
    await expect.poll(dialog).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each(THEME_MODES)(
    "draws in the theme around its trigger, with its words at AA: $label",
    async ({ name, mode, label }) => {
      const host = mount(
        <Theme name={name} mode={mode} tokens={{ "--ui-radius-xl": "3px" }}>
          <Example />
        </Theme>,
      );
      await userEvent.click(find(host, "button"));
      await expect.poll(dialog).not.toBeNull();
      const around = dialog()!.closest("[data-ui-theme]")!;
      expect([around.getAttribute("data-ui-theme"), around.getAttribute("data-ui-mode")]).toEqual([
        name,
        mode,
      ]);
      expect(getComputedStyle(dialog()!).borderTopLeftRadius).toBe("3px");
      expectAaContrast(dialog()!, `dialog in ${label}`);
    },
  );
});

describe("Dialog, at the side", () => {
  it("is a sheet as tall as the screen at its end, its body scrolling and its footer at its foot", async () => {
    const host = mount(
      <Dialog.Root>
        <Dialog.Trigger render={<Button.Root />}>Inbox</Dialog.Trigger>
        <Dialog.Popup placement="side">
          <Dialog.Header>
            <Dialog.Title>Inbox</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <p style={{ height: "3000px" }}>Book meetings in Google Calendar?</p>
          </Dialog.Body>
          <Dialog.Footer>Only what needs a project admin.</Dialog.Footer>
        </Dialog.Popup>
      </Dialog.Root>,
    );
    await userEvent.click(find(host, "button"));
    await expect.poll(dialog).not.toBeNull();
    const box = dialog()!.getBoundingClientRect();
    expect(box.height).toBeGreaterThan(window.innerHeight - 20);
    expect(window.innerWidth - box.right).toBeLessThan(10);
    const body = find(dialog()!, "p").parentElement!;
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    const footer = dialog()!.lastElementChild!;
    expect(footer.getBoundingClientRect().bottom).toBeCloseTo(box.bottom, 0);
    expect(getComputedStyle(footer).boxShadow).not.toBe("none");
  });

  it("draws a large title as a display line: larger than the usual one, in the display weight", async () => {
    const host = mount(
      <Dialog.Root>
        <Dialog.Trigger render={<Button.Root />}>Inbox</Dialog.Trigger>
        <Dialog.Popup placement="side">
          <Dialog.Header>
            <Dialog.Title size="lg">Inbox</Dialog.Title>
            <Dialog.Title>Needs you</Dialog.Title>
          </Dialog.Header>
        </Dialog.Popup>
      </Dialog.Root>,
    );
    await userEvent.click(find(host, "button"));
    await expect.poll(dialog).not.toBeNull();
    const [large, usual] = [...dialog()!.querySelectorAll("h2")].map((node) =>
      getComputedStyle(node),
    );
    expect(Number.parseFloat(large!.fontSize)).toBeGreaterThan(Number.parseFloat(usual!.fontSize));
    const display = getComputedStyle(dialog()!).getPropertyValue("--ui-weight-display").trim();
    expect(large!.fontWeight).toBe(display);
  });
});
