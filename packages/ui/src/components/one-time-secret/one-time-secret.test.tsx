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

const CODES = Array.from({ length: 10 }, (_, index) => `ab12c-${10000 + index}`);

/** What the page asked the browser to save, once `act` ran: each file's name and its text. */
async function savedBy(act: () => Promise<void>): Promise<{ name: string; text: string }[]> {
  const files: Blob[] = [];
  const names: string[] = [];
  vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
    if (file instanceof Blob) {
      files.push(file);
    }
    return "#saved";
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function save(
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  await act();
  const texts = await Promise.all(files.map((file) => file.text()));
  return texts.map((text, index) => ({ name: names[index] ?? "", text }));
}

describe("OneTimeSecret, with several values", () => {
  function codes() {
    return (
      <OneTimeSecret.Root value={CODES} style={{ width: "350px" }}>
        <OneTimeSecret.Value aria-label="Recovery codes" />
        <OneTimeSecret.Actions hint="Shown only now.">
          <OneTimeSecret.Copy />
          <OneTimeSecret.Download fileName="recovery-codes.txt" />
        </OneTimeSecret.Actions>
      </OneTimeSecret.Root>
    );
  }
  const press = (host: HTMLElement, index: number) => host.querySelectorAll("button")[index]!;

  it("lists them in two columns, each row read from its start", () => {
    const host = mount(codes());
    const list = find(host, "ol[aria-label='Recovery codes'][role=list]");
    const items = [...list.querySelectorAll("li")];
    expect(items.map((item) => item.textContent)).toEqual(CODES);
    const [first, second, third] = items.map((item) => item.getBoundingClientRect());
    expect(second!.top).toBe(first!.top);
    expect(second!.left).toBeGreaterThan(first!.right);
    expect(third!.left).toBe(first!.left);
    expect(getComputedStyle(list).userSelect).toBe("all");
  });

  it("is named by its label when it shows one", () => {
    const host = mount(
      <OneTimeSecret.Root value={CODES}>
        <OneTimeSecret.Value label="Recovery codes" />
      </OneTimeSecret.Root>,
    );
    const id = find(host, "ol").getAttribute("aria-labelledby") ?? "";
    expect(document.getElementById(id)?.textContent).toBe("Recovery codes");
  });

  it("copies them one to a line, and says so in the line both buttons share", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const host = mount(codes());
    expect(host.querySelectorAll("[role=status]")).toHaveLength(1);
    expect(said(host).textContent).toBe("Shown only now.");
    await userEvent.click(press(host, 0));
    expect(write).toHaveBeenCalledExactlyOnceWith(CODES.join("\n"));
    await expect.poll(() => said(host).textContent).toBe("It’s on your clipboard.");
    expect(press(host, 0).textContent).toBe("Copied");
  });

  it("saves them as a text file, one to a line, by keyboard, and says so", async () => {
    const host = mount(codes());
    const saved = await savedBy(async () => {
      press(host, 1).focus();
      await userEvent.keyboard("{Enter}");
    });
    expect(saved).toEqual([{ name: "recovery-codes.txt", text: `${CODES.join("\n")}\n` }]);
    expect(said(host).textContent).toBe("The file was downloaded.");
  });

  it("says a refused copy in the failure's ink, in the shared line", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const host = mount(codes());
    const calm = getComputedStyle(said(host)).color;
    await userEvent.click(press(host, 0));
    await expect.poll(() => said(host).textContent).toContain("It couldn’t be copied.");
    expect(getComputedStyle(said(host)).color).not.toBe(calm);
  });

  it("gives both buttons one width, over the whole row", () => {
    const host = mount(codes());
    const [copy, download] = [press(host, 0), press(host, 1)].map((b) => b.getBoundingClientRect());
    expect(copy!.width).toBeCloseTo(download!.width, 0);
    expect(download!.right - copy!.left).toBeCloseTo(350, 0);
    expect(download!.left - copy!.right).toBeCloseTo(8, 0);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {codes()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});

describe("OneTimeSecret, in a row", () => {
  const key = (value = "GEZD GNBV GY3T QOJQ") => (
    <OneTimeSecret.Root value={value} layout="row" style={{ width: "350px" }}>
      <OneTimeSecret.Value label="Setup key" />
      <OneTimeSecret.Copy />
    </OneTimeSecret.Root>
  );
  const box = (element: Element) => element.getBoundingClientRect();

  it("sets the key under its name at the start and its button at the end", () => {
    const host = mount(key());
    expect(find(host, "code").textContent).toBe("GEZD GNBV GY3T QOJQ");
    expect(box(button(host)).left).toBeGreaterThan(box(find(host, "code")).right);
    expect(box(button(host)).right).toBeCloseTo(box(host).left + 350, 0);
    expect(getComputedStyle(button(host)).height).toBe("32px");
  });

  it("breaks a key that does not fit rather than hide a part of it", () => {
    const host = mount(key("G".repeat(64)));
    expect(box(find(host, "code")).right).toBeLessThanOrEqual(box(button(host)).left);
    expect(
      find(host, "code").getClientRects().length + box(find(host, "code")).height,
    ).toBeGreaterThan(30);
  });

  it("says that it copied in a line under both, which takes no room before", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const host = mount(key());
    const before = box(host).height;
    await userEvent.click(button(host));
    await expect.poll(() => said(host).textContent).toBe("It’s on your clipboard.");
    expect(box(said(host)).top).toBeGreaterThanOrEqual(box(button(host)).bottom);
    expect(box(host).height).toBeGreaterThan(before);
  });
});
