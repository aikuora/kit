import { afterEach, describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { CheckGlyph } from "../../primitives/icon/index.ts";
import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { OneTimeSecret } from "./index.ts";

afterEach(() => {
  unmountAll();
  vi.restoreAllMocks();
});

const SHOWN = "b7e2c9f4-3a1d-4f6e-8c05-91d2a7e4f3b6";

function secret(props: Partial<OneTimeSecret.RootProps> = {}) {
  return (
    <OneTimeSecret.Root value={SHOWN} {...props}>
      <OneTimeSecret.Value label="web-app’s secret" />
      <OneTimeSecret.Copy>Copy secret</OneTimeSecret.Copy>
      <OneTimeSecret.Notice />
    </OneTimeSecret.Root>
  );
}

const button = (host: HTMLElement) => find(host, "button");
const said = (host: HTMLElement) => find(host, "[role=status]");

describe("OneTimeSecret", () => {
  it("shows the secret whole on a phone, broken inside its block, never scrolled", async () => {
    await page.viewport(390, 800);
    const host = mount(<div style={{ width: "220px" }}>{secret()}</div>);
    const pre = find(host, "pre");
    expect(find(host, "pre > code").textContent).toBe(SHOWN);
    expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);
    expect(pre.hasAttribute("tabindex")).toBe(false);
    expect(getComputedStyle(find(host, "pre > code")).userSelect).toBe("all");
    await page.viewport(1280, 800);
  });

  it("copies the secret, then says so on its button, with a tick, and to a screen reader", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const onCopiedChange = vi.fn();
    const tick = find(mount(<CheckGlyph />), "svg").innerHTML;
    const host = mount(secret({ onCopiedChange }));
    expect(said(host).textContent).toBe("");
    expect(button(host).querySelector("svg")).toBeNull();
    await userEvent.click(button(host));
    expect(write).toHaveBeenCalledExactlyOnceWith(SHOWN);
    await expect.poll(() => button(host).textContent).toBe("Copied");
    expect(said(host).textContent).toBe("It’s on your clipboard.");
    expect(find(button(host), "svg").innerHTML).toBe(tick);
    expect(onCopiedChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("says when the browser refuses to copy, in the failure's ink, and how to copy it by hand", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {secret()}
      </Theme>,
    );
    await userEvent.click(button(host));
    await expect
      .poll(() => said(host).textContent)
      .toBe("It couldn’t be copied. Select it and copy it by hand.");
    expect(button(host).textContent).toBe("Copy secret");
    expect(button(host).querySelector("svg")).toBeNull();
    expect(getComputedStyle(said(host)).color).not.toBe(getComputedStyle(find(host, "p")).color);
    expectAaContrast(host, "copying refused");
  });

  it("puts its className on its button, and keeps the row beside its line as it is", () => {
    const host = mount(
      <OneTimeSecret.Root value={SHOWN}>
        <OneTimeSecret.Copy className="wide">Copy secret</OneTimeSecret.Copy>
      </OneTimeSecret.Root>,
    );
    const row = find(host, "div:has(> button)");
    expect(button(host).classList.contains("wide")).toBe(true);
    expect(row.classList.contains("wide")).toBe(false);
    expect(getComputedStyle(row).display).toBe("flex");
    expect(getComputedStyle(row).alignItems).toBe("center");
  });

  it("says it couldn't be copied where the page has no clipboard, as one served without TLS", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    onTestFinished(() => {
      Reflect.deleteProperty(navigator, "clipboard");
    });
    expect(navigator.clipboard).toBeUndefined();
    const host = mount(secret());
    await userEvent.click(button(host));
    await expect
      .poll(() => said(host).textContent)
      .toBe("It couldn’t be copied. Select it and copy it by hand.");
    expect(button(host).textContent).toBe("Copy secret");
  });

  it("follows a copied state kept outside", () => {
    const host = mount(secret({ copied: true }));
    expect(button(host).textContent).toBe("Copied");
    expect(said(host).textContent).toBe("It’s on your clipboard.");
  });

  it("warns that it is shown only now, on the waiting status's tint", () => {
    const host = mount(secret());
    const notice = find(host, "[data-status]");
    expect(notice.getAttribute("data-status")).toBe("waiting");
    expect(notice.textContent).toBe("Shown only now. No one can see it again, not even you.");
  });

  it.each(THEME_MODES.flatMap((theme) => [false, true].map((copied) => ({ ...theme, copied }))))(
    "has its words at AA contrast, copied: $copied, in $label",
    ({ name, mode, copied, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {secret({ copied })}
        </Theme>,
      );
      expectAaContrast(host, label);
    },
  );
});
