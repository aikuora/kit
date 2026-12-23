import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { TagList } from "./index.ts";

afterEach(unmountAll);

function sent() {
  return (
    <TagList.Root>
      <TagList.Item>
        <TagList.Name>Recipient</TagList.Name>
        <TagList.Hint>The address it writes to</TagList.Hint>
      </TagList.Item>
      <TagList.Item>
        <TagList.Name>Subject</TagList.Name>
      </TagList.Item>
    </TagList.Root>
  );
}

describe("TagList", () => {
  it("is a list of tags, each a name and the hint under it", () => {
    const host = mount(sent());
    expect(host.querySelectorAll("ul > li")).toHaveLength(2);
    const [name, hint] = [...find(host, "li").children];
    expect(name!.textContent).toBe("Recipient");
    expect(hint!.getBoundingClientRect().top).toBeGreaterThan(name!.getBoundingClientRect().top);
  });

  it("draws each tag raised, with no list marker, and wraps them in a row", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {sent()}
      </Theme>,
    );
    expect(getComputedStyle(find(host, "ul")).listStyleType).toBe("none");
    expect(getComputedStyle(find(host, "ul")).flexWrap).toBe("wrap");
    expect(getComputedStyle(find(host, "li")).boxShadow).not.toBe("none");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {sent()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
