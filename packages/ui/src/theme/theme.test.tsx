import { afterEach, describe, expect, it } from "vite-plus/test";

import { contrastRatio, toRgba } from "../testing/colors.ts";
import { mount, unmountAll } from "../testing/mount.tsx";
import { colorTokenAt, find, tokenAt } from "../testing/read.ts";
import { THEME_MODES } from "../testing/themes.ts";
import { Theme, tokenNames } from "./index.ts";

afterEach(unmountAll);

/** An element that draws one token of each kind and nothing else, so what is tested is the theme. */
function Swatch() {
  return (
    <div
      data-testid="swatch"
      style={{
        backgroundColor: "var(--ui-accent)",
        fontFamily: "var(--ui-font-ui)",
        paddingLeft: "var(--ui-space-4)",
        borderTopLeftRadius: "var(--ui-radius-sm)",
      }}
    >
      Approve
    </div>
  );
}

function themed(name: string | undefined, mode: "dark" | "light" | undefined) {
  const host = mount(
    <Theme name={name} mode={mode} data-testid="theme">
      <Swatch />
    </Theme>,
  );
  return { theme: find(host, "[data-testid=theme]"), swatch: find(host, "[data-testid=swatch]") };
}

describe("the neutral theme, drawn when no theme is set", () => {
  it("declares every token of the theme API on the page", () => {
    const missing = tokenNames.filter((name) => tokenAt(document.documentElement, name) === "");
    expect(missing).toEqual([]);
  });

  it("uses the system's fonts and none of Aikuora's", () => {
    const fonts = [
      tokenAt(document.documentElement, "--ui-font-ui"),
      tokenAt(document.documentElement, "--ui-font-code"),
    ].join(" ");
    expect(fonts).toContain("system-ui");
    expect(fonts).not.toMatch(/hanken|fragment/i);
  });

  it("draws with the neutral accent, not Aikuora's", () => {
    const plain = mount(<Swatch />);
    const aikuora = themed("aikuora", "dark");
    expect(getComputedStyle(find(plain, "[data-testid=swatch]")).backgroundColor).not.toBe(
      getComputedStyle(aikuora.swatch).backgroundColor,
    );
  });
});

describe("every theme in every mode", () => {
  it.each(THEME_MODES)("declares every token in $label", ({ name, mode }) => {
    const { theme } = themed(name, mode);
    const missing = tokenNames.filter((token) => tokenAt(theme, token) === "");
    expect(missing).toEqual([]);
  });

  it("changes the ground with the mode, in each theme", () => {
    for (const name of ["neutral", "aikuora"]) {
      const dark = colorTokenAt(themed(name, "dark").theme, "--ui-bg");
      const light = colorTokenAt(themed(name, "light").theme, "--ui-bg");
      expect(dark).not.toEqual(light);
    }
  });

  it("draws the neutral theme in the mode a bare Theme sets, with no theme around it", () => {
    const dark = colorTokenAt(themed(undefined, "dark").theme, "--ui-bg");
    const light = colorTokenAt(themed(undefined, "light").theme, "--ui-bg");
    expect(dark).toEqual(colorTokenAt(themed("neutral", "dark").theme, "--ui-bg"));
    expect(light).toEqual(colorTokenAt(themed("neutral", "light").theme, "--ui-bg"));
    expect(dark).not.toEqual(light);
  });

  it("keeps a derived token in step with an overridden one, with no theme around", async () => {
    const host = mount(
      <Theme tokens={{ "--ui-accent": "rgb(11, 22, 33)" }} data-testid="theme">
        <Swatch />
      </Theme>,
    );
    const theme = find(host, "[data-testid=theme]");
    expect(tokenAt(theme, "--ui-focus")).toBe("rgb(11, 22, 33)");
    expect(tokenAt(theme, "--ui-accent-hover")).not.toBe(
      tokenAt(document.documentElement, "--ui-accent-hover"),
    );
  });

  it("keeps the theme when only the mode changes, and the mode when only the theme does", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark" data-testid="outer">
        <Theme mode="light" data-testid="inner">
          <Theme name="neutral" data-testid="innermost">
            Approve
          </Theme>
        </Theme>
      </Theme>,
    );
    expect(find(host, "[data-testid=inner]").dataset["uiTheme"]).toBe("aikuora");
    expect(find(host, "[data-testid=inner]").dataset["uiMode"]).toBe("light");
    expect(find(host, "[data-testid=innermost]").dataset["uiTheme"]).toBe("neutral");
    expect(find(host, "[data-testid=innermost]").dataset["uiMode"]).toBe("light");
  });
});

describe("Aikuora's theme", () => {
  const SYSTEM_V2 = {
    dark: {
      "--ui-bg": "oklch(0.13 0 0)",
      "--ui-ink": "oklch(0.97 0 0)",
      "--ui-accent": "oklch(0.88 0.128 115)",
      "--ui-surface-1": "oklch(0.172 0 0)",
      "--ui-status-ok": "oklch(0.65 0.08 120)",
      "--ui-status-bad": "oklch(0.62 0.104 30)",
      "--ui-status-wait": "oklch(0.78 0.096 85)",
    },
    light: {
      "--ui-bg": "oklch(0.962 0 0)",
      "--ui-ink": "oklch(0.2 0 0)",
      "--ui-accent": "oklch(0.88 0.128 115)",
      "--ui-surface-1": "oklch(0.99 0 0)",
      "--ui-status-ok": "oklch(0.65 0.08 120)",
      "--ui-status-bad": "oklch(0.62 0.104 30)",
      "--ui-status-wait": "oklch(0.78 0.096 85)",
    },
  };

  it.each(["dark", "light"] as const)(
    "holds System v2's tokens and the status colors in %s",
    (mode) => {
      const { theme } = themed("aikuora", mode);
      for (const [name, expected] of Object.entries(SYSTEM_V2[mode])) {
        expect(colorTokenAt(theme, name), `${mode} ${name}`).toEqual(toRgba(expected));
      }
    },
  );

  // The accent is pale, so what it draws as a line, a mark or a focus takes a shade of its own.
  it.each(THEME_MODES)(
    "draws the accent's mark and the focus at 3:1 or more on every surface in $label",
    ({ name, mode, label }) => {
      const { theme } = themed(name, mode);
      const surfaces = ["--ui-bg", "--ui-bg-raised", "--ui-surface-sunk", "--ui-field-bg"].concat([
        "--ui-surface-1",
        "--ui-surface-2",
        "--ui-surface-3",
      ]);
      const low = ["--ui-accent-mark", "--ui-focus"].flatMap((mark) =>
        surfaces
          .map((surface) => ({
            mark,
            surface,
            ratio: contrastRatio(colorTokenAt(theme, mark), colorTokenAt(theme, surface)),
          }))
          .filter(({ ratio }) => ratio < 3),
      );
      expect(low, label).toEqual([]);
    },
  );

  it("names Hanken Grotesk and Fragment Mono, and loads both", async () => {
    const { theme } = themed("aikuora", "dark");
    expect(tokenAt(theme, "--ui-font-ui")).toMatch(/^'?"?Hanken Grotesk/);
    expect(tokenAt(theme, "--ui-font-code")).toMatch(/^'?"?Fragment Mono/);
    expect((await document.fonts.load('16px "Hanken Grotesk Variable"')).length).toBeGreaterThan(0);
    expect((await document.fonts.load('16px "Fragment Mono"')).length).toBeGreaterThan(0);
  });
});

describe("a token overridden for one subtree", () => {
  it.each([
    {
      kind: "color",
      token: "--ui-accent",
      value: "rgb(11, 22, 33)",
      read: (s: CSSStyleDeclaration) => s.backgroundColor,
      expected: "rgb(11, 22, 33)",
    },
    {
      kind: "font",
      token: "--ui-font-ui",
      value: '"Overridden", serif',
      read: (s: CSSStyleDeclaration) => s.fontFamily,
      expected: "Overridden, serif",
    },
    {
      kind: "spacing",
      token: "--ui-space-4",
      value: "37px",
      read: (s: CSSStyleDeclaration) => s.paddingLeft,
      expected: "37px",
    },
    {
      kind: "radius",
      token: "--ui-radius-sm",
      value: "23px",
      read: (s: CSSStyleDeclaration) => s.borderTopLeftRadius,
      expected: "23px",
    },
  ])("changes what is drawn: $kind", ({ token, value, read, expected }) => {
    const host = mount(
      <Theme name="aikuora" mode="dark" tokens={{ [token]: value }}>
        <Swatch />
      </Theme>,
    );
    expect(read(getComputedStyle(find(host, "[data-testid=swatch]")))).toBe(expected);
  });

  it("leaves what is outside the subtree as it was", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Theme tokens={{ "--ui-accent": "rgb(11, 22, 33)" }}>
          <Swatch />
        </Theme>
        <Swatch />
      </Theme>,
    );
    const [inside, outside] = host.querySelectorAll("[data-testid=swatch]");
    expect(getComputedStyle(inside!).backgroundColor).toBe("rgb(11, 22, 33)");
    expect(getComputedStyle(outside!).backgroundColor).not.toBe("rgb(11, 22, 33)");
  });

  it("lets a nested theme override the one around it", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Theme name="neutral" mode="light" data-testid="inner">
          <Swatch />
        </Theme>
      </Theme>,
    );
    const inner = find(host, "[data-testid=inner]");
    expect(colorTokenAt(inner, "--ui-bg")).toEqual(
      colorTokenAt(themed("neutral", "light").theme, "--ui-bg"),
    );
  });
});
