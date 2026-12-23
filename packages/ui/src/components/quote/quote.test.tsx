import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Quote } from "./index.ts";

afterEach(unmountAll);

function words() {
  return (
    <Quote.Root>
      <Quote.Text>Sends a follow-up email to a contact.</Quote.Text>
      <Quote.Source>Written by AndesLab’s developers.</Quote.Source>
    </Quote.Root>
  );
}

describe("Quote", () => {
  it("is a figure that holds the words quoted and who wrote them", () => {
    const host = mount(words());
    expect(find(host, "figure > blockquote").textContent).toBe(
      "Sends a follow-up email to a contact.",
    );
    expect(find(host, "figure > figcaption").textContent).toBe("Written by AndesLab’s developers.");
  });

  it("sets the words between quotation marks, in italics, after a rule", () => {
    const host = mount(words());
    const text = find(host, "blockquote");
    expect(getComputedStyle(text, "::before").content).toBe('"“"');
    expect(getComputedStyle(text, "::after").content).toBe('"”"');
    expect(getComputedStyle(text).fontStyle).toBe("italic");
    expect(getComputedStyle(find(host, "figure")).borderLeftWidth).toBe("2px");
    expect(getComputedStyle(find(host, "figure")).marginLeft).toBe("0px");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {words()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
