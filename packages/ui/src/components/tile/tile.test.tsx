import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Tile } from "./index.ts";

afterEach(unmountAll);

const PLAIN = ["raised", "outline", "accent"] as const;
const TONED = ["success", "failure", "waiting"] as const;
const LOOKS = [...PLAIN, ...TONED] as const;

describe("Tile", () => {
  it("holds its glyph, hidden from a screen reader unless it is named", () => {
    const quiet = find(mount(<Tile.Root>M</Tile.Root>), "span");
    expect(quiet.getAttribute("aria-hidden")).toBe("true");
    const named = find(mount(<Tile.Root label="Mailer">M</Tile.Root>), "span");
    expect([named.getAttribute("role"), named.getAttribute("aria-label")]).toEqual([
      "img",
      "Mailer",
    ]);
  });

  it("grows with its size, and rounds into a circle when asked", () => {
    const sizes = (["xs", "sm", "md", "lg", "xl"] as const).map(
      (size) =>
        find(mount(<Tile.Root size={size}>M</Tile.Root>), "span").getBoundingClientRect().width,
    );
    expect(sizes).toEqual([...sizes].toSorted((a, b) => a - b));
    expect(new Set(sizes).size).toBe(5);
    const round = find(mount(<Tile.Root shape="round">M</Tile.Root>), "span");
    expect(Number.parseFloat(getComputedStyle(round).borderTopLeftRadius)).toBeGreaterThanOrEqual(
      round.getBoundingClientRect().width / 2,
    );
  });

  it("draws a status on its corner as a mark of that status", () => {
    const host = mount(<Tile.Root status="waiting">M</Tile.Root>);
    const mark = find(host, "[data-status=waiting]");
    const tile = find(host, "span").getBoundingClientRect();
    expect(mark.getBoundingClientRect().right).toBeGreaterThan(tile.right);
  });

  it("draws each look apart from the others", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {LOOKS.map((look) => (
          <Tile.Root key={look} look={look}>
            M
          </Tile.Root>
        ))}
      </Theme>,
    );
    const drawn = [...host.querySelectorAll("[data-ui-theme] > span")].map((tile) => {
      const style = getComputedStyle(tile);
      return `${style.backgroundColor} ${style.color} ${style.boxShadow}`;
    });
    expect(new Set(drawn).size).toBe(LOOKS.length);
  });

  it.each(THEME_MODES.flatMap((theme) => PLAIN.map((look) => ({ ...theme, look }))))(
    "has its letters at AA contrast: $look in $label",
    ({ name, mode, look, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Tile.Root look={look} size="lg">
            G
          </Tile.Root>
        </Theme>,
      );
      expectAaContrast(host, `${look} in ${label}`);
    },
  );

  it.each(THEME_MODES.flatMap((theme) => TONED.map((look) => ({ ...theme, look }))))(
    "draws the glyph of a status look at 3:1 against its tint: $look in $label",
    ({ name, mode, look, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Tile.Root look={look}>M</Tile.Root>
        </Theme>,
      );
      const tile = find(host, "[data-ui-theme] > span");
      const ground = groundOf(tile);
      const ink = over(toRgba(getComputedStyle(tile).color), ground);
      expect(contrastRatio(ink, ground), `${look} in ${label}`).toBeGreaterThanOrEqual(3);
    },
  );
});
