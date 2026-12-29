import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find, tokenAt } from "../../testing/read.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Surface } from "../../primitives/surface/index.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "./index.ts";

afterEach(unmountAll);

const VARIANTS = ["primary", "secondary", "danger", "ghost"] as const;

describe("Button", () => {
  it("is made of a root and an icon part", () => {
    const host = mount(
      <Button.Root>
        <Button.Icon>
          <svg viewBox="0 0 16 16" />
        </Button.Icon>
        Approve
      </Button.Root>,
    );
    expect(find(host, "button").textContent).toBe("Approve");
    expect(find(host, "button span[aria-hidden=true] svg")).toBeTruthy();
  });

  it("draws another element through render, keeping its look", () => {
    const host = mount(
      <Button.Root variant="primary" nativeButton={false} render={<a href="/approve" />}>
        Approve
      </Button.Root>,
    );
    const link = find(host, "a[href='/approve']");
    expect(link.textContent).toBe("Approve");
    expect(
      sameColor(
        getComputedStyle(link).backgroundColor,
        getComputedStyle(
          find(mount(<Button.Root variant="primary">Approve</Button.Root>), "button"),
        ).backgroundColor,
      ),
    ).toBe(true);
  });

  it("keeps the builder's className and lets it win over the button's own classes", () => {
    const host = mount(<Button.Root className="own ak:px-ui-3">Approve</Button.Root>);
    const button = find(host, "button");
    expect(button.classList.contains("own")).toBe(true);
    expect(getComputedStyle(button).paddingLeft).toBe("12px");
  });

  it("is reached by Tab and shows a ring when the keyboard focuses it", async () => {
    const host = mount(<Button.Root>Approve</Button.Root>);
    const button = find(host, "button");
    expect(focusRingOf(button).drawn).toBe(false);
    await tabTo(button);
    expect(focusRingOf(button)).toMatchObject({ drawn: true });
    expect(focusRingOf(button).width).toBeGreaterThanOrEqual(2);
  });

  it("clicks with Enter and with Space", async () => {
    const onClick = vi.fn();
    const host = mount(<Button.Root onClick={onClick}>Approve</Button.Root>);
    await tabTo(find(host, "button"));
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("draws a danger button in the theme's danger fill, apart from the primary one", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Button.Root variant="danger">Revoke key</Button.Root>
        <Button.Root variant="primary">Approve</Button.Root>
      </Theme>,
    );
    const [danger, primary] = [...host.querySelectorAll("button")];
    expect(
      sameColor(getComputedStyle(danger!).backgroundColor, tokenAt(danger!, "--ui-danger")),
    ).toBe(true);
    expect(getComputedStyle(danger!).backgroundColor).not.toBe(
      getComputedStyle(primary!).backgroundColor,
    );
  });

  it("answers the pointer: hover changes the fill", async () => {
    const host = mount(<Button.Root variant="primary">Approve</Button.Root>);
    const button = find(host, "button");
    const rest = getComputedStyle(button).backgroundColor;
    await userEvent.hover(button);
    await expect.poll(() => getComputedStyle(button).backgroundColor).not.toBe(rest);
  });

  it("when disabled ignores clicks and the keyboard, and says so", async () => {
    const onClick = vi.fn();
    const host = mount(
      <Button.Root disabled onClick={onClick}>
        Approve
      </Button.Root>,
    );
    const button = find(host, "button");
    button.click();
    await userEvent.tab();
    expect(onClick).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(button);
    expect(button.hasAttribute("disabled") || button.getAttribute("aria-disabled") === "true").toBe(
      true,
    );
  });

  it("when loading is busy, ignores clicks, and keeps its place in the tab order", async () => {
    const onClick = vi.fn();
    const host = mount(
      <Button.Root loading onClick={onClick}>
        Approve
      </Button.Root>,
    );
    const button = find(host, "button");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("svg")).not.toBeNull();
    await tabTo(button);
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each(THEME_MODES.flatMap((theme) => VARIANTS.map((variant) => ({ ...theme, variant }))))(
    "has text at AA contrast: $variant in $label",
    ({ name, mode, variant, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Button.Root variant={variant}>Approve</Button.Root>
        </Theme>,
      );
      expectAaContrast(host, `${variant} in ${label}`);
    },
  );
});

describe("Button, square", () => {
  it("is as wide as it is high at every size, for a glyph alone", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const host = mount(
        <Button.Root size={size} square aria-label="Close">
          ×
        </Button.Root>,
      );
      const box = find(host, "button").getBoundingClientRect();
      expect(Math.round(box.width)).toBe(Math.round(box.height));
    }
  });
});

const fillOf = (element: Element) => getComputedStyle(element).backgroundColor;

/** What an element paints over what is behind it, as one opaque color. */
function painted(element: Element) {
  return over(toRgba(fillOf(element)), groundOf(element.parentElement!));
}

describe("a secondary button", () => {
  it.each(THEME_MODES)(
    "is filled with a surface on the page's ground in $label",
    ({ name, mode }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Button.Root>Cancel</Button.Root>
        </Theme>,
      );
      const button = find(host, "button");
      expect(sameColor(fillOf(button), tokenAt(button, "--ui-surface-2"))).toBe(true);
    },
  );

  it.each(
    THEME_MODES.flatMap((theme) =>
      (["base", "raised", "overlay"] as const).map((tone) => ({ ...theme, tone })),
    ),
  )("stands out from a $tone surface in $label, more under the pointer", async (theme) => {
    const host = mount(
      <Theme name={theme.name} mode={theme.mode}>
        <Surface tone={theme.tone}>
          <Button.Root>Cancel</Button.Root>
        </Surface>
      </Theme>,
    );
    const button = find(host, "button");
    const surface = groundOf(button.parentElement!);
    const rest = contrastRatio(painted(button), surface);
    expect(rest).toBeGreaterThan(1.1);
    await userEvent.hover(button);
    expect(contrastRatio(painted(button), surface)).toBeGreaterThan(rest);
    expectAaContrast(host, `secondary on ${theme.tone} in ${theme.label}`);
    await userEvent.unhover(button);
  });

  it("is as on the ground again in a theme, or a sunk surface, inside a surface", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Surface>
          <Theme mode="light">
            <Button.Root>In a theme</Button.Root>
          </Theme>
          <Surface tone="sunk">
            <Button.Root>In a well</Button.Root>
          </Surface>
        </Surface>
      </Theme>,
    );
    for (const button of host.querySelectorAll("button")) {
      expect(sameColor(fillOf(button), tokenAt(button, "--ui-surface-2"))).toBe(true);
    }
  });
});
