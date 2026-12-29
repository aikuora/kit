import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { contrastWithLight, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Field } from "../field/index.ts";
import { CodeField } from "./index.ts";

afterEach(() => {
  unmountAll();
  vi.unstubAllGlobals();
});

function code(props: Partial<CodeField.RootProps> = {}, field: Partial<Field.RootProps> = {}) {
  return (
    <Field.Root {...field}>
      <Field.Label>6-digit code</Field.Label>
      <CodeField.Root {...props} />
      <Field.Description>It works for 10 minutes.</Field.Description>
      <Field.Error>That code isn’t right.</Field.Error>
    </Field.Root>
  );
}

/** The places a person sees, without the input that carries the value to a form. */
const placesOf = (host: Element) => [
  ...host.querySelectorAll<HTMLInputElement>("[role=group] input"),
];
const written = (host: Element) =>
  placesOf(host)
    .map((place) => place.value)
    .join("");

/** Pastes `text` where the focus is, as the browser does. */
function paste(text: string) {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", text);
  document.activeElement!.dispatchEvent(
    new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
  );
}

/** Fills an input as a browser that offers a value does: all at once, with no key pressed. */
function offer(input: HTMLInputElement, value: string) {
  const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
  set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("CodeField", () => {
  it("has a place per character, six unless told, one stop for the keyboard", async () => {
    const host = mount(code());
    expect(placesOf(host)).toHaveLength(6);
    expect(placesOf(mount(code({ length: 4 })))).toHaveLength(4);
    await tabTo(placesOf(host)[0]!);
    expect(focusRingOf(placesOf(host)[0]!).drawn).toBe(true);
    await userEvent.tab();
    expect(host.contains(document.activeElement)).toBe(false);
  });

  it("moves on as each place fills, takes digits alone, and goes back as they are deleted", async () => {
    const host = mount(code());
    placesOf(host)[0]!.focus();
    await userEvent.keyboard("4a2");
    expect(written(host)).toBe("42");
    expect(document.activeElement).toBe(placesOf(host)[2]);
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(written(host)).toBe("");
    expect(document.activeElement).toBe(placesOf(host)[0]);
  });

  it("corrects the last place of a full code with Backspace, and goes on back from there", async () => {
    const onValueComplete = vi.fn();
    const host = mount(code({ onValueComplete }));
    placesOf(host)[0]!.focus();
    await userEvent.keyboard("123456{Backspace}");
    expect(written(host)).toBe("12345");
    expect(document.activeElement).toBe(placesOf(host)[5]);
    await userEvent.keyboard("9");
    expect(written(host)).toBe("123459");
    expect(onValueComplete.mock.calls.map(([value]) => String(value))).toEqual([
      "123456",
      "123459",
    ]);
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(written(host)).toBe("123");
    await userEvent.keyboard("789");
    expect(written(host)).toBe("123789");
  });

  it("leaves a full code as it is when it is read only", async () => {
    const host = mount(code({ defaultValue: "123456", readOnly: true }));
    placesOf(host)[5]!.focus();
    await userEvent.keyboard("{Backspace}");
    expect(written(host)).toBe("123456");
  });

  it.each(["424242", "424 242", " 424-242\n"])(
    "fills every place with a code that is pasted: %j",
    async (text) => {
      const onValueComplete = vi.fn();
      const host = mount(code({ onValueComplete }));
      placesOf(host)[0]!.focus();
      paste(text);
      await expect.poll(() => written(host)).toBe("424242");
      expect(onValueComplete).toHaveBeenCalledTimes(1);
      expect(onValueComplete.mock.calls[0]?.[0]).toBe("424242");
    },
  );

  it.each([
    ["111111", 5],
    ["111111", 2],
    ["11", 2],
  ])("replaces %j whole with a code pasted in place %i", async (before, place) => {
    const onValueComplete = vi.fn();
    const host = mount(code({ defaultValue: before, onValueComplete }));
    placesOf(host)[place]!.focus();
    paste("987 654");
    await expect.poll(() => written(host)).toBe("987654");
    expect(onValueComplete).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(placesOf(host)[5]);
  });

  it("replaces a whole code in Firefox too, whose paste event takes no text when it is made", async () => {
    const onPasteCapture = vi.fn();
    const host = mount(code({ defaultValue: "111111", onPasteCapture }));
    placesOf(host)[5]!.focus();
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "987654");
    const pasted = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
    const Native = ClipboardEvent;
    vi.stubGlobal(
      "ClipboardEvent",
      class extends Native {
        constructor(type: string, { bubbles, cancelable }: ClipboardEventInit = {}) {
          super(type, {
            bubbles,
            cancelable,
            clipboardData: new DataTransfer(),
          } as ClipboardEventInit);
        }
      },
    );
    document.activeElement!.dispatchEvent(pasted);
    await expect.poll(() => written(host)).toBe("987654");
    expect(onPasteCapture).toHaveBeenCalledTimes(1);
  });

  it("leaves a paste alone when whoever uses the field prevents it", () => {
    const onValueChange = vi.fn();
    const onPasteCapture = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const host = mount(code({ defaultValue: "111111", onPasteCapture, onValueChange }));
    placesOf(host)[5]!.focus();
    paste("987654");
    expect(onPasteCapture).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(written(host)).toBe("111111");
  });

  it("writes a part of a code from the place it is pasted in", async () => {
    const host = mount(code({ defaultValue: "11" }));
    placesOf(host)[2]!.focus();
    paste("22");
    await expect.poll(() => written(host)).toBe("1122");
  });

  it("keeps what fits of a longer code", async () => {
    const host = mount(code());
    placesOf(host)[0]!.focus();
    paste("4242429999");
    await expect.poll(() => written(host)).toBe("424242");
  });

  it("fills every place with the code the browser offers, asked for by its first alone", async () => {
    const host = mount(code());
    const [first, ...others] = placesOf(host);
    expect(first!.autocomplete).toBe("one-time-code");
    expect(first!.maxLength).toBe(6);
    expect(new Set(others.map((place) => place.autocomplete))).toEqual(new Set(["off"]));
    expect(new Set(placesOf(host).map((place) => place.inputMode))).toEqual(new Set(["numeric"]));
    offer(first!, "424242");
    await expect.poll(() => written(host)).toBe("424242");
  });

  it("is named by its field, each place after the first by its number, in the words given", () => {
    const host = mount(code({ placeLabel: (place, length) => `Dígito ${place} de ${length}` }));
    const [first, second] = placesOf(host);
    expect([...(first!.labels ?? [])].map((label) => label.textContent)).toEqual(["6-digit code"]);
    expect(second!.getAttribute("aria-label")).toBe("Dígito 2 de 6");
    expect(placesOf(mount(code()))[5]!.getAttribute("aria-label")).toBe("Character 6 of 6");
    const group = find(host, "[role=group]");
    const labelledBy = group.getAttribute("aria-labelledby") ?? "";
    expect(document.getElementById(labelledBy)?.textContent).toBe("6-digit code");
    const said = (group.getAttribute("aria-describedby") ?? "").split(" ");
    expect(said.map((id) => document.getElementById(id)?.textContent)).toContain(
      "It works for 10 minutes.",
    );
  });

  it("sends its value with a form, and marks every place while it is refused", () => {
    const host = mount(
      <form>{code({ name: "code", defaultValue: "424242" }, { invalid: true })}</form>,
    );
    const form = find(host, "form");
    expect(form instanceof HTMLFormElement && new FormData(form).get("code")).toBe("424242");
    for (const place of placesOf(host)) {
      expect(place.getAttribute("aria-invalid")).toBe("true");
    }
  });

  it.each([
    [1280, 352, 44],
    [390, 342, 48],
    [320, 272, 38],
  ])("spreads its places over the field at %ipx, square", async (width, field, place) => {
    await page.viewport(width, 844);
    const host = mount(<div style={{ width: `${field}px` }}>{code()}</div>);
    const boxes = placesOf(host).map((input) => input.getBoundingClientRect());
    const row = find(host, "[role=group]").getBoundingClientRect();
    expect(row.width).toBe(field);
    expect(boxes[0]!.left).toBe(row.left);
    expect(boxes[5]!.right).toBeCloseTo(row.right, 0);
    for (const box of boxes) {
      expect(Math.abs(box.width - place)).toBeLessThan(1);
      expect(Math.abs(box.height - box.width)).toBeLessThan(1);
    }
    expect(getComputedStyle(placesOf(host)[0]!).fontSize).toBe("16px");
    await page.viewport(1280, 800);
  });

  it.each(THEME_MODES)("has its characters at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {code({ defaultValue: "424242" })}
      </Theme>,
    );
    for (const place of placesOf(host)) {
      const { ratio, required } = contrastWithLight(place);
      expect(ratio, label).toBeGreaterThanOrEqual(required);
    }
  });
});
