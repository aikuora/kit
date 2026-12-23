import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Avatar } from "./index.ts";

afterEach(unmountAll);

describe("Avatar", () => {
  it("shows a person's initials in a circle, hidden from a screen reader beside their name", () => {
    const avatar = find(mount(<Avatar.Root initials="LF" />), "span");
    expect(avatar.textContent).toBe("LF");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(Number.parseFloat(getComputedStyle(avatar).borderTopLeftRadius)).toBeGreaterThanOrEqual(
      avatar.getBoundingClientRect().width / 2,
    );
  });

  it("is an image named by the person's name when nothing beside it names them", () => {
    const avatar = find(mount(<Avatar.Root initials="LF" label="Lucía Fernández" />), "span");
    expect([avatar.getAttribute("role"), avatar.getAttribute("aria-label")]).toEqual([
      "img",
      "Lucía Fernández",
    ]);
  });

  it("grows with its size", () => {
    const widths = (["xs", "sm", "md", "lg"] as const).map(
      (size) =>
        find(mount(<Avatar.Root initials="LF" size={size} />), "span").getBoundingClientRect()
          .width,
    );
    expect(widths).toEqual([20, 24, 32, 44]);
  });

  it.each(THEME_MODES)("has its initials at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Avatar.Root initials="LF" size="lg" />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
