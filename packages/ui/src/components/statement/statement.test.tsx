import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Statement } from "./index.ts";

afterEach(unmountAll);

const TONES = ["neutral", "waiting"] as const;

function change(tone: (typeof TONES)[number]) {
  return (
    <Statement.Root tone={tone}>
      <Statement.Icon>
        <svg viewBox="0 0 16 16">
          <path d="M3 8h10" stroke="currentColor" />
        </svg>
      </Statement.Icon>
      <Statement.Title>
        It changes something outside AndesCRM: an email really leaves.
      </Statement.Title>
      <Statement.Description>A sent email can’t be taken back.</Statement.Description>
    </Statement.Root>
  );
}

describe("Statement", () => {
  it("says the fact, then what follows, after a round mark a screen reader skips", () => {
    const host = mount(change("neutral"));
    const [title, description] = [...host.querySelectorAll("p")];
    expect(title!.textContent).toContain("an email really leaves");
    expect(description!.textContent).toBe("A sent email can’t be taken back.");
    const icon = find(host, "span");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getBoundingClientRect().right).toBeLessThan(title!.getBoundingClientRect().left);
    expect(description!.getBoundingClientRect().left).toBe(title!.getBoundingClientRect().left);
  });

  it("marks a fact to weigh with the waiting tint, apart from a quiet one", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {change("neutral")}
        {change("waiting")}
      </Theme>,
    );
    const [quiet, weigh] = [...host.querySelectorAll("span[aria-hidden]")];
    expect(getComputedStyle(quiet!).color).not.toBe(getComputedStyle(weigh!).color);
    expect(getComputedStyle(quiet!).backgroundColor).not.toBe(
      getComputedStyle(weigh!).backgroundColor,
    );
  });

  it.each(THEME_MODES.flatMap((theme) => TONES.map((tone) => ({ ...theme, tone }))))(
    "has its words at AA and its glyph at 3:1: $tone in $label",
    ({ name, mode, tone, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {change(tone)}
        </Theme>,
      );
      expectAaContrast(host, `${tone} in ${label}`);
      const icon = find(host, "span[aria-hidden]");
      const ground = groundOf(icon);
      const ink = over(toRgba(getComputedStyle(icon).color), ground);
      expect(contrastRatio(ink, ground)).toBeGreaterThanOrEqual(3);
    },
  );
});
