import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { Prose } from "../../components/prose/index.ts";
import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Link } from "./index.ts";

afterEach(unmountAll);

/** What makes a link look like one, and its type. */
function lookOf(element: Element) {
  const { color, textDecorationLine, textDecorationColor, fontSize, fontWeight, padding } =
    getComputedStyle(element);
  return { color, textDecorationLine, textDecorationColor, fontSize, fontWeight, padding };
}

describe("Link", () => {
  it("leads where its href says, in the type of the words around it, reached by keyboard", async () => {
    const host = mount(
      <p style={{ fontSize: "21px", fontWeight: 600 }}>
        Already have an account? <Link href="#sign-in">Sign in</Link>
      </p>,
    );
    const link = find(host, "a[href='#sign-in']");
    expect(getComputedStyle(link).fontSize).toBe("21px");
    expect(getComputedStyle(link).fontWeight).toBe("600");
    expect(getComputedStyle(link).textDecorationLine).toBe("underline");
    await tabTo(link);
    expect(focusRingOf(link).drawn).toBe(true);
  });

  it("looks the same drawn as a button, which the keyboard presses", async () => {
    const press = vi.fn();
    const host = mount(
      <p style={{ fontSize: "14px" }}>
        <Link href="#again">Send it again</Link>
        <Link render={<button type="button" onClick={press} />}>Send it again</Link>
      </p>,
    );
    const button = find(host, "button");
    expect(lookOf(button)).toEqual(lookOf(find(host, "a")));
    await tabTo(button);
    await userEvent.keyboard("{Enter} ");
    expect(press).toHaveBeenCalledTimes(2);
  });

  it("has the look of a link in long-form text", () => {
    const host = mount(
      <Prose.Paragraph>
        <Link href="#own">one</Link>
        <Prose.Link href="#prose">other</Prose.Link>
      </Prose.Paragraph>,
    );
    expect(lookOf(find(host, "[href='#own']"))).toEqual(lookOf(find(host, "[href='#prose']")));
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Link href="#sign-in">Sign in</Link>
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
