import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Divider } from "./index.ts";

afterEach(unmountAll);

const wide = (child: React.ReactElement) => mount(<div style={{ width: "300px" }}>{child}</div>);

describe("Divider", () => {
  it("is a rule as wide as what it is in, which a screen reader is told of", () => {
    const rule = find(wide(<Divider />), "[role=separator]");
    expect(rule.getBoundingClientRect().width).toBe(300);
    expect(rule.getBoundingClientRect().height).toBe(1);
    expect(rule.childElementCount).toBe(0);
  });

  it("holds words in its middle, read as text, with a hidden rule of one width at each side", () => {
    const host = wide(<Divider>or with your email</Divider>);
    expect(host.querySelector("[role=separator]")).toBeNull();
    expect(host.textContent).toBe("or with your email");
    const [before, after] = [...host.querySelectorAll("[aria-hidden=true]")].map(
      (side) => side.getBoundingClientRect().width,
    );
    expect(before).toBeGreaterThan(16);
    expect(after).toBeCloseTo(before!, 1);
  });

  it("wraps long words between its rules rather than leave its width", () => {
    const host = wide(
      <Divider>{"or go on with the email of your organization ".repeat(4)}</Divider>,
    );
    const root = find(host, "div > div");
    expect(root.scrollWidth).toBeLessThanOrEqual(300);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Divider>or</Divider>
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
