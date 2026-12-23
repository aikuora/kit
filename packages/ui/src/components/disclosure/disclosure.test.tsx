import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Disclosure } from "./index.ts";

afterEach(unmountAll);

function technical(defaultOpen = false) {
  return (
    <Disclosure.Root defaultOpen={defaultOpen}>
      <Disclosure.Trigger hint="For developers">Technical details</Disclosure.Trigger>
      <Disclosure.Panel>POST https://api.mailer.com/v1/messages</Disclosure.Panel>
    </Disclosure.Root>
  );
}

const panel = (host: HTMLElement) => host.querySelector("[data-open]:not(button) > div");

describe("Disclosure", () => {
  it("folds its detail under a button that says whether it is open", async () => {
    const host = mount(technical());
    const trigger = find(host, "button");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(host.textContent).not.toContain("api.mailer.com");
    await userEvent.click(trigger);
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("true");
    expect(host.textContent).toContain("api.mailer.com");
    expect(trigger.getAttribute("aria-controls")).toBe(panel(host)?.id);
  });

  it("opens and closes with Enter and Space, and shows a ring when the keyboard reaches it", async () => {
    const host = mount(technical());
    const trigger = find(host, "button");
    await tabTo(trigger);
    expect(focusRingOf(trigger).drawn).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard(" ");
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("says for whom it is while closed, and turns its chevron when open", async () => {
    const host = mount(technical());
    const trigger = find(host, "button");
    const hint = [...trigger.querySelectorAll("span")].find(
      (span) => span.textContent === "For developers",
    )!;
    expect(getComputedStyle(hint).display).not.toBe("none");
    const chevron = find(trigger, "svg");
    const closed = getComputedStyle(chevron).rotate;
    await userEvent.click(trigger);
    await expect.poll(() => getComputedStyle(hint).display).toBe("none");
    expect(getComputedStyle(chevron).rotate).toBe("90deg");
    expect(closed).toBe("none");
  });

  it.each(THEME_MODES.flatMap((theme) => [false, true].map((open) => ({ ...theme, open }))))(
    "has its words at AA contrast, open $open, in $label",
    ({ name, mode, open, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {technical(open)}
        </Theme>,
      );
      expectAaContrast(host, `${open ? "open" : "closed"} in ${label}`);
    },
  );
});
