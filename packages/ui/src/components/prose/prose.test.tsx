import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Prose } from "./index.ts";

afterEach(unmountAll);

function Page() {
  return (
    <Prose.Root>
      <Prose.Heading level={1}>Approvals</Prose.Heading>
      <Prose.Paragraph>The lead of the page.</Prose.Paragraph>
      <Prose.Heading id="usage">Usage</Prose.Heading>
      <Prose.Paragraph>
        Call <Prose.Code>approve</Prose.Code> with the effect; read the{" "}
        <Prose.Link href="#usage">usage</Prose.Link>, which is <Prose.Strong>short</Prose.Strong>.
      </Prose.Paragraph>
      <Prose.Heading level={3}>Steps</Prose.Heading>
      <Prose.List ordered>
        <Prose.Item>Ask</Prose.Item>
        <Prose.Item>Approve</Prose.Item>
      </Prose.List>
    </Prose.Root>
  );
}

describe("Prose", () => {
  it("draws each heading as its level's element, larger the higher it is", () => {
    const host = mount(<Page />);
    const size = (selector: string) =>
      Number.parseFloat(getComputedStyle(find(host, selector)).fontSize);
    expect(size("h1")).toBeGreaterThan(size("h2"));
    expect(size("h2")).toBeGreaterThan(size("h3"));
    expect(host.querySelector("ol > li")).not.toBeNull();
  });

  it("draws the first paragraph under the title as the lead, larger than the rest", () => {
    const host = mount(<Page />);
    const [lead, body] = [...host.querySelectorAll("p")];
    expect(Number.parseFloat(getComputedStyle(lead!).fontSize)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(body!).fontSize),
    );
  });

  it("sets code within a sentence apart, and draws a focused link's ring", async () => {
    const host = mount(<Page />);
    expect(getComputedStyle(find(host, "code")).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    await userEvent.tab();
    expect(document.activeElement).toBe(find(host, "a"));
    expect(focusRingOf(find(host, "a")).drawn).toBe(true);
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Page />
      </Theme>,
    );
    expectAaContrast(find(host, "[data-ui-theme] > div"), `prose in ${name}, ${mode}`);
  });
});
