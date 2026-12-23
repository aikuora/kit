import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, contrastWithLight } from "../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../testing/colors.ts";
import { mount, unmountAll } from "../testing/mount.tsx";
import { find } from "../testing/read.ts";
import { THEME_MODES } from "../testing/themes.ts";
import { Surface } from "../primitives/surface/index.ts";
import { Theme } from "../theme/index.ts";
import { Button } from "./button/index.ts";
import { Composer } from "./composer/index.ts";
import { Field } from "./field/index.ts";

afterEach(unmountAll);

const VARIANTS = ["primary", "secondary", "danger", "ghost"] as const;
const TONES = ["base", "raised", "overlay", "sunk"] as const;

// What the pressed state paints: the fill and ink of each variant's `active:` rule, set by hand
// because a test cannot hold a button pressed.
const PRESSED = {
  primary: { backgroundColor: "var(--ui-accent-press)" },
  secondary: { backgroundColor: "var(--ui-surface-press)" },
  danger: { backgroundColor: "var(--ui-danger-press)" },
  ghost: { backgroundColor: "var(--ui-press)", color: "var(--ui-ink)" },
} as const;

const FIELD_STATES = ["hovered", "focused", "invalid", "disabled"] as const;
const FIELDS = THEME_MODES.flatMap((theme) => FIELD_STATES.map((state) => ({ ...theme, state })));

const COMPOSER_STATES = ["hovered", "focused", "held"] as const;
const COMPOSERS = THEME_MODES.flatMap((theme) =>
  COMPOSER_STATES.map((state) => ({ ...theme, state })),
);

const BUTTONS = THEME_MODES.flatMap((theme) => VARIANTS.map((variant) => ({ ...theme, variant })));

describe("the states a user sees text in", () => {
  it.each(BUTTONS)(
    "keeps a button's text at AA while the pointer is over it: $variant in $label",
    async ({ name, mode, variant, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Button.Root variant={variant}>Approve</Button.Root>
        </Theme>,
      );
      await userEvent.hover(find(host, "button"));
      expect(find(host, "button").matches(":hover")).toBe(true);
      expectAaContrast(host, `${variant} hovered in ${label}`);
    },
  );

  it.each(BUTTONS)(
    "keeps a button's text at AA while it is pressed: $variant in $label",
    ({ name, mode, variant, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Button.Root variant={variant} style={PRESSED[variant]}>
            Approve
          </Button.Root>
        </Theme>,
      );
      expectAaContrast(host, `${variant} pressed in ${label}`);
    },
  );

  it.each(THEME_MODES.flatMap((theme) => TONES.map((tone) => ({ ...theme, tone }))))(
    "keeps the text on a $tone surface at AA, its light included: $label",
    ({ name, mode, tone, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Surface tone={tone}>Approve</Surface>
        </Theme>,
      );
      const { ratio, required } = contrastWithLight(find(host, "div > div"));
      expect(ratio, `${tone} in ${label}`).toBeGreaterThanOrEqual(required);
    },
  );

  it.each(FIELDS)(
    "keeps a field's words and what is typed in it at AA while it is $state: $label",
    async ({ name, mode, state, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Field.Root invalid={state === "invalid"} disabled={state === "disabled"}>
            <Field.Label>API key</Field.Label>
            <Field.Control defaultValue="nk_4f9a0c2e7b" />
            <Field.Description>Sealed in this browser before it is sent.</Field.Description>
            <Field.Error>A notes API key has 32 characters.</Field.Error>
          </Field.Root>
        </Theme>,
      );
      const input = find(host, "input");
      if (state === "hovered") {
        await userEvent.hover(input);
        expect(input.matches(":hover")).toBe(true);
      }
      if (state === "focused") {
        input.focus();
        expect(input.matches(":focus-visible")).toBe(true);
      }
      expectAaContrast(host, `field ${state} in ${label}`);
      // WCAG asks no contrast of a control that is turned off, so a disabled value may lie muted.
      if (state !== "disabled") {
        const { ratio, required } = contrastWithLight(input);
        expect(ratio, `the value of a field ${state} in ${label}`).toBeGreaterThanOrEqual(required);
      }
    },
  );

  it.each(COMPOSERS)(
    "keeps what is written in a composer, or why it is held, at AA while it is $state: $label",
    async ({ name, mode, state, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Composer.Root
            held={state === "held" ? "Approve or reject the request above to go on" : undefined}
            defaultValue="Book the design review on Friday"
          >
            <Composer.Input />
            <Composer.Send />
          </Composer.Root>
        </Theme>,
      );
      const input = find(host, "textarea");
      if (state === "hovered") {
        await userEvent.hover(input);
        expect(input.matches(":hover")).toBe(true);
      }
      if (state === "focused") {
        input.focus();
        expect(input.matches(":focus-visible")).toBe(true);
      }
      const words = state === "held" ? "::placeholder" : null;
      const ground = groundOf(input);
      const ink = over(toRgba(getComputedStyle(input, words).color), ground);
      expect(contrastRatio(ink, ground), `${state} in ${label}`).toBeGreaterThanOrEqual(4.5);
    },
  );
});
