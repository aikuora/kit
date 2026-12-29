import { afterEach, describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { colorTokenAt, find } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Field } from "./index.ts";

afterEach(unmountAll);

interface ExampleProps {
  invalid?: boolean;
  disabled?: boolean;
}

/** A connector's credential, as an admin enters it. */
function Credential({ invalid = false, disabled = false }: ExampleProps) {
  return (
    <Field.Root invalid={invalid} disabled={disabled}>
      <Field.Label>API key</Field.Label>
      <Field.Control type="password" autoComplete="off" />
      <Field.Description>Sealed in this browser before it is sent.</Field.Description>
      <Field.Error>A notes API key has 32 characters.</Field.Error>
    </Field.Root>
  );
}

/** The field's input; the test fails if there is none. */
function formOf(host: HTMLElement): HTMLFormElement {
  const found = find(host, "form");
  if (!(found instanceof HTMLFormElement)) {
    throw new Error("there is no form");
  }
  return found;
}

function input(host: HTMLElement): HTMLInputElement {
  const found = find(host, "input");
  if (!(found instanceof HTMLInputElement)) {
    throw new Error("the control is not an input");
  }
  return found;
}

/** The ids an element is described by. */
const describedBy = (element: Element) =>
  (element.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);

/** The id of the element under `host` whose words are `text`. */
function idOf(host: HTMLElement, text: string): string {
  const element = [...host.querySelectorAll("[id]")].find((node) => node.textContent === text);
  if (element === undefined) {
    throw new Error(`no element with an id says ${text}`);
  }
  return element.id;
}

describe("Field", () => {
  it("names its control by its label, and a click on the label focuses the control", async () => {
    const host = mount(<Credential />);
    const labels = [...(input(host).labels ?? [])].map((label) => label.textContent);
    expect(labels).toEqual(["API key"]);
    await userEvent.click(find(host, "label"));
    expect(document.activeElement).toBe(input(host));
  });

  it("describes its control by its description, and draws no error while the value stands", () => {
    const host = mount(<Credential />);
    expect(describedBy(input(host))).toEqual([
      idOf(host, "Sealed in this browser before it is sent."),
    ]);
    expect(input(host).hasAttribute("aria-invalid")).toBe(false);
    expect(host.textContent).not.toContain("32 characters");
  });

  it("when invalid, marks its control so and describes it by its error as well", () => {
    const host = mount(<Credential invalid />);
    expect(input(host).getAttribute("aria-invalid")).toBe("true");
    expect(describedBy(input(host))).toEqual(
      expect.arrayContaining([
        idOf(host, "Sealed in this browser before it is sent."),
        idOf(host, "A notes API key has 32 characters."),
      ]),
    );
  });

  it("shows the error validate returns, once the control is left, and takes it back once fixed", async () => {
    const host = mount(
      <Field.Root
        validationMode="onBlur"
        validate={(value) =>
          String(value).length === 32 ? null : "A notes API key has 32 characters."
        }
      >
        <Field.Label>API key</Field.Label>
        <Field.Control type="password" />
        <Field.Error />
      </Field.Root>,
    );
    await userEvent.click(input(host));
    await userEvent.keyboard("too-short");
    await userEvent.tab();
    await expect.poll(() => input(host).getAttribute("aria-invalid")).toBe("true");
    expect(describedBy(input(host))).toEqual([idOf(host, "A notes API key has 32 characters.")]);
    await userEvent.fill(input(host), "k".repeat(32));
    await userEvent.tab();
    await expect.poll(() => input(host).hasAttribute("aria-invalid")).toBe(false);
    expect(host.textContent).not.toContain("32 characters");
  });

  it("is reached with Tab, and its control draws the theme's focus ring", async () => {
    const host = mount(<Credential />);
    await tabTo(input(host));
    expect(focusRingOf(input(host))).toMatchObject({ drawn: true });
    expect(focusRingOf(input(host)).width).toBeGreaterThanOrEqual(2);
  });

  it("when disabled, is skipped by Tab, takes no typing, and still says its name", async () => {
    const host = mount(
      <>
        <Credential disabled />
        <button type="button">Save</button>
      </>,
    );
    await tabTo(find(host, "button"));
    expect(document.activeElement).toBe(find(host, "button"));
    expect(input(host).disabled).toBe(true);
    await userEvent.click(input(host), { force: true });
    await userEvent.keyboard("secret");
    expect(input(host).value).toBe("");
    expect(input(host).labels?.[0]?.textContent).toBe("API key");
    expect(find(host, "label").hasAttribute("data-disabled")).toBe(true);
  });

  it("hands an input's own props to its control: a password the browser does not fill", () => {
    const host = mount(<Credential />);
    expect(input(host).type).toBe("password");
    expect(input(host).getAttribute("autocomplete")).toBe("off");
  });

  it("draws its control on the field surface, its edge in the failure's ink while invalid", async () => {
    const valid = input(mount(<Credential />));
    const invalid = input(mount(<Credential invalid />));
    const failure = colorTokenAt(invalid, "--ui-status-bad-ink");
    const edge = (element: HTMLElement) => getComputedStyle(element).borderTopColor;
    expect(sameColor(edge(valid), edge(invalid))).toBe(false);
    expect(sameColor(edge(invalid), `rgba(${failure.join(", ")})`)).toBe(true);
    await userEvent.hover(invalid);
    expect(sameColor(edge(invalid), `rgba(${failure.join(", ")})`)).toBe(true);
  });

  it("strengthens its control's edge under the pointer, and leaves a disabled one flat", async () => {
    const host = mount(
      <>
        <Credential />
        <Credential disabled />
      </>,
    );
    const [resting, disabled] = [...host.querySelectorAll("input")];
    const edge = (element: Element) => getComputedStyle(element).borderTopColor;
    const before = edge(resting!);
    await userEvent.hover(resting!);
    await expect.poll(() => edge(resting!)).not.toBe(before);
    expect(getComputedStyle(disabled!).cursor).toBe("not-allowed");
    expect(getComputedStyle(disabled!).backgroundColor).not.toBe(
      getComputedStyle(resting!).backgroundColor,
    );
  });

  it("draws each part as another element through render, and merges a className", () => {
    const host = mount(
      <Field.Root render={<section />} className="custom-root">
        <Field.Label>API key</Field.Label>
        <Field.Control />
        <Field.Description render={<span />}>Sealed in this browser.</Field.Description>
      </Field.Root>,
    );
    expect(find(host, "section").classList).toContain("custom-root");
    expect(getComputedStyle(find(host, "section")).display).toBe("flex");
    expect(find(host, "section > span").textContent).toBe("Sealed in this browser.");
  });

  it("marks its error with a shape of its own, hidden from a screen reader, as tall as a line", () => {
    const host = mount(<Credential invalid />);
    const error = find(host, `[id="${idOf(host, "A notes API key has 32 characters.")}"]`);
    const mark = find(error, "svg");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.getBoundingClientRect().height).toBeCloseTo(
      Number.parseFloat(getComputedStyle(error).lineHeight),
    );
  });

  it("says the words of the check that refused the value when its error has none", async () => {
    const host = mount(
      <Field.Root validationMode="onBlur">
        <Field.Label>API key</Field.Label>
        <Field.Control required />
        <Field.Error />
      </Field.Root>,
    );
    await userEvent.fill(input(host), "k");
    await userEvent.clear(input(host));
    await userEvent.tab();
    await expect.poll(() => input(host).getAttribute("aria-invalid")).toBe("true");
    expect(host.textContent).toContain(input(host).validationMessage);
  });

  it.each(THEME_MODES)(
    "draws its error's mark at 3:1 against the ground: $label",
    ({ name, mode, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Credential invalid />
        </Theme>,
      );
      const mark = find(host, "svg");
      const ground = groundOf(mark);
      const ink = over(toRgba(getComputedStyle(mark).color), ground);
      expect(contrastRatio(ink, ground), label).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(THEME_MODES)(
    "has its label, description and error at AA contrast: $label",
    ({ name, mode, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Credential invalid />
        </Theme>,
      );
      expectAaContrast(host, `field in ${label}`);
    },
  );
});

describe("a field on a phone", () => {
  it.each(["sm", "md", "lg"] as const)(
    "sets what is typed at 16 pixels, so iOS does not zoom the page into it: %s",
    async (size) => {
      await page.viewport(1280, 800);
      const host = mount(
        <Field.Root>
          <Field.Label>Email</Field.Label>
          <Field.Control size={size} />
        </Field.Root>,
      );
      const wide = getComputedStyle(input(host)).fontSize;
      expect(wide).toBe(size === "lg" ? "15px" : "14px");
      await page.viewport(390, 844);
      expect(getComputedStyle(input(host)).fontSize).toBe("16px");
      await page.viewport(1280, 800);
    },
  );
});

describe("Field.Password", () => {
  const field = (props: { disabled?: boolean } = {}) => (
    <Field.Root {...props}>
      <Field.Label>Password</Field.Label>
      <Field.Password autoComplete="new-password" defaultValue="correct horse" />
      <Field.Description>At least 8 characters.</Field.Description>
    </Field.Root>
  );

  it("shows what is typed and hides it again, by keyboard, saying which", async () => {
    const host = mount(field());
    const show = find(host, "button");
    expect(input(host).type).toBe("password");
    expect(show.getAttribute("aria-label")).toBe("Show the password");
    expect(show.getAttribute("aria-pressed")).toBe("false");
    await tabTo(show);
    expect(focusRingOf(show).drawn).toBe(true);
    await userEvent.keyboard("{Enter}");
    expect(input(host).type).toBe("text");
    expect(input(host).value).toBe("correct horse");
    expect(show.getAttribute("aria-pressed")).toBe("true");
    await userEvent.keyboard(" ");
    expect(input(host).type).toBe("password");
  });

  it("is named and described by its field, and nothing corrects or spells what is typed", () => {
    const host = mount(field());
    expect([...(input(host).labels ?? [])].map((label) => label.textContent)).toEqual(["Password"]);
    expect(describedBy(input(host))).toContain(idOf(host, "At least 8 characters."));
    expect(input(host).getAttribute("spellcheck")).toBe("false");
    expect(input(host).getAttribute("autocapitalize")).toBe("none");
  });

  it.each(["sm", "md", "lg"] as const)(
    "holds its button inside the input's edge, clear of the text: %s",
    (size) => {
      const host = mount(
        <Field.Root>
          <Field.Label>Password</Field.Label>
          <Field.Password size={size} />
        </Field.Root>,
      );
      const edge = input(host).getBoundingClientRect();
      const button = find(host, "button").getBoundingClientRect();
      expect(button.top).toBeGreaterThan(edge.top);
      expect(button.bottom).toBeLessThan(edge.bottom);
      expect(button.right).toBeLessThan(edge.right);
      expect(button.width).toBeCloseTo(button.height, 0);
      const end = Number.parseFloat(getComputedStyle(input(host)).paddingRight);
      expect(edge.right - end).toBeLessThanOrEqual(button.left);
    },
  );

  it("does not submit the form it is in, and is off when its field is", async () => {
    let submitted = 0;
    const host = mount(<form onSubmit={() => (submitted += 1)}>{field()}</form>);
    await userEvent.click(find(host, "button"));
    expect(submitted).toBe(0);
    const off = mount(field({ disabled: true }));
    expect(input(off).disabled).toBe(true);
    expect(find(off, "button").hasAttribute("disabled")).toBe(true);
  });

  it.each([
    [
      "Enter in the input",
      async (host: HTMLElement) => {
        input(host).focus();
        await userEvent.keyboard("{Enter}");
      },
    ],
    [
      "a script",
      (host: HTMLElement) => {
        input(host).focus();
        formOf(host).requestSubmit();
      },
    ],
  ] as const)(
    "is hidden again as its form is sent by %s, its value and the focus kept",
    async (_, send) => {
      const sent: unknown[] = [];
      const host = mount(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            sent.push(input(form).type, new FormData(form).get("password"));
          }}
        >
          <Field.Root>
            <Field.Label>Password</Field.Label>
            <Field.Password name="password" defaultValue="correct horse" />
          </Field.Root>
        </form>,
      );
      await userEvent.click(find(host, "button"));
      expect(input(host).type).toBe("text");
      await send(host);
      expect(sent).toEqual(["password", "correct horse"]);
      expect(document.activeElement).toBe(input(host));
      await expect.poll(() => find(host, "button").getAttribute("aria-pressed")).toBe("false");
      expect(input(host).type).toBe("password");
      await userEvent.click(find(host, "button"));
      expect(input(host).type).toBe("text");
    },
  );

  it("stays shown while the browser refuses to send its form", async () => {
    const host = mount(
      <form>
        <Field.Password defaultValue="correct horse" />
        <input required aria-label="Name" />
      </form>,
    );
    await userEvent.click(find(host, "button"));
    formOf(host).requestSubmit();
    expect(input(host).type).toBe("text");
  });
});
