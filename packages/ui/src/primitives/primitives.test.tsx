import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../testing/accessibility.ts";
import { mount, unmountAll } from "../testing/mount.tsx";
import { find } from "../testing/read.ts";
import { THEME_MODES } from "../testing/themes.ts";
import { Theme } from "../theme/index.ts";
import { Hidden } from "./hidden/index.ts";
import { Stack } from "./stack/index.ts";
import { Surface } from "./surface/index.ts";
import { Text } from "./text/index.ts";

afterEach(unmountAll);

describe("Surface", () => {
  it("lifts each tone off the ground by its own fill", () => {
    const fills = (["base", "raised", "overlay", "sunk"] as const).map(
      (tone) =>
        getComputedStyle(
          find(
            mount(
              <Theme name="aikuora" mode="dark">
                <Surface tone={tone}>Approve</Surface>
              </Theme>,
            ),
            "[data-ui-theme] > div",
          ),
        ).backgroundColor,
    );
    expect(new Set(fills).size).toBe(4);
  });

  it("draws another element through render, and with no padding when asked", () => {
    const host = mount(
      <Surface render={<section />} padding="none">
        Approve
      </Surface>,
    );
    expect(getComputedStyle(find(host, "section")).paddingLeft).toBe("0px");
  });

  it.each(THEME_MODES)("has text at AA contrast in $label", ({ name, mode, label }) => {
    for (const tone of ["base", "raised", "overlay", "sunk"] as const) {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Surface tone={tone}>Approve</Surface>
        </Theme>,
      );
      expectAaContrast(host, `${tone} in ${label}`);
    }
  });
});

describe("Text", () => {
  it("is a paragraph at the theme's body size, in its ink, until told otherwise", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Text>Approve</Text>
      </Theme>,
    );
    const style = getComputedStyle(find(host, "p"));
    expect(style.fontSize).toBe("15px");
    expect(style.marginTop).toBe("0px");
  });

  it("takes each size of the theme, the code font and another element", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Text size="lead" family="code" render={<h2 />}>
          Approve
        </Text>
      </Theme>,
    );
    const style = getComputedStyle(find(host, "h2"));
    expect(style.fontSize).toBe("18px");
    expect(style.fontFamily).toContain("Fragment Mono");
  });

  it.each(THEME_MODES)(
    "has text at AA contrast in $label, in ink and in muted",
    ({ name, mode, label }) => {
      for (const tone of ["ink", "muted"] as const) {
        const host = mount(
          <Theme name={name} mode={mode}>
            <Text tone={tone}>Approve</Text>
          </Theme>,
        );
        expectAaContrast(host, `${tone} in ${label}`);
      }
    },
  );
});

describe("Stack", () => {
  it("puts its children in a column a theme step apart, and in a row when asked", () => {
    const column = find(
      mount(
        <Stack>
          <b>One</b>
          <b>Two</b>
        </Stack>,
      ),
      "div",
    );
    const row = find(
      mount(
        <Stack direction="row" gap="lg">
          <b>One</b>
          <b>Two</b>
        </Stack>,
      ),
      "div",
    );
    expect(getComputedStyle(column).flexDirection).toBe("column");
    expect(getComputedStyle(column).rowGap).toBe("16px");
    expect(getComputedStyle(row).flexDirection).toBe("row");
    expect(getComputedStyle(row).columnGap).toBe("32px");
  });
});

describe("Hidden", () => {
  it("keeps its text for a screen reader and draws nothing", () => {
    const host = mount(<Hidden>Approved by the team</Hidden>);
    const rect = find(host, "span").getBoundingClientRect();
    expect(find(host, "span").textContent).toBe("Approved by the team");
    expect([rect.width, rect.height]).toEqual([1, 1]);
    expect(getComputedStyle(find(host, "span")).clipPath).not.toBe("none");
  });
});
