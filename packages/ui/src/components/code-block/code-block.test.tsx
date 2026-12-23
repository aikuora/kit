import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Prose } from "../prose/index.ts";
import { CodeBlock } from "./index.ts";

afterEach(unmountAll);

const LONG = `const approval = await request({ effect: "Write /srv/notes/2026", reason: "${"x".repeat(120)}" });`;

function Block() {
  return (
    <CodeBlock.Root style={{ width: "320px" }}>
      <CodeBlock.Label>TypeScript</CodeBlock.Label>
      <CodeBlock.Pre>
        <Prose.Code>
          <span style={{ color: "var(--code-token-keyword)" }}>const</span> {LONG}
        </Prose.Code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

describe("CodeBlock", () => {
  it("draws its code as a pre holding a code, the code with no look of its own", () => {
    const host = mount(<Block />);
    const code = find(host, "pre > code");
    const style = getComputedStyle(code);
    expect([style.paddingLeft, style.backgroundColor]).toEqual(["0px", "rgba(0, 0, 0, 0)"]);
    expect(style.fontSize).toBe(getComputedStyle(find(host, "pre")).fontSize);
    expect(style.fontFamily).toBe(getComputedStyle(find(host, "pre")).fontFamily);
  });

  it("colors a highlighter's tokens from the theme: a keyword in the ink", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Block />
      </Theme>,
    );
    const keyword = find(host, "pre span");
    expect(getComputedStyle(keyword).color).toBe(
      getComputedStyle(find(host, "[data-ui-theme]")).color,
    );
  });

  it("scrolls a long line inside the block, which the keyboard reaches with a ring", async () => {
    const host = mount(<Block />);
    const pre = find(host, "pre");
    expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);
    await userEvent.tab();
    expect(document.activeElement).toBe(pre);
    expect(focusRingOf(pre).drawn).toBe(true);
  });

  it("with wrap, breaks a long line inside the block, which then needs no focus to scroll", () => {
    const host = mount(
      <CodeBlock.Root style={{ width: "240px" }}>
        <CodeBlock.Label>Secret</CodeBlock.Label>
        <CodeBlock.Pre wrap>
          <code>{`sk_${"b7e2c9f43a1d4f6e8c0591d2a7e4f3b6".repeat(3)}`}</code>
        </CodeBlock.Pre>
      </CodeBlock.Root>,
    );
    const pre = find(host, "pre");
    expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);
    expect(find(host, "pre > code").getBoundingClientRect().height).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(pre).lineHeight) * 2,
    );
    expect(pre.hasAttribute("tabindex")).toBe(false);
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Block />
      </Theme>,
    );
    expectAaContrast(find(host, "[data-ui-theme] > div"), `a block of code in ${name}, ${mode}`);
  });
});
