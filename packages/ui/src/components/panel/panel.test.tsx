import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Panel } from "./index.ts";

afterEach(unmountAll);

function Customers({ tone }: { tone?: "base" | "sunk" | "plain" }) {
  return (
    <Panel.Root tone={tone}>
      <Panel.Header>
        <Panel.Title>Customers</Panel.Title>
        <Panel.Meta>2 organizations</Panel.Meta>
        <Panel.Link href="#customers">All customers</Panel.Link>
      </Panel.Header>
      <Panel.Body>Acme and BigBang.</Panel.Body>
    </Panel.Root>
  );
}

describe("Panel", () => {
  it("is a section named by an h2, with a link onward at the end of its head", () => {
    const host = mount(<Customers />);
    expect(find(host, "section h2").textContent).toBe("Customers");
    const link = find(host, "a[href='#customers']");
    expect(link.textContent).toBe("All customers");
    expect(find(link, "svg").getAttribute("aria-hidden")).toBe("true");
    expect(link.getBoundingClientRect().right).toBeGreaterThan(
      find(host, "section").getBoundingClientRect().right - 40,
    );
  });

  it("draws each tone apart: lit, sunk, and plain with no surface", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Customers tone="base" />
        <Customers tone="sunk" />
        <Customers tone="plain" />
      </Theme>,
    );
    const [base, sunk, plain] = [...host.querySelectorAll("section")].map(
      (section) => getComputedStyle(section).backgroundColor,
    );
    expect(base).not.toBe(sunk);
    expect(plain).toBe("rgba(0, 0, 0, 0)");
  });

  it("leaves the room of a head above a body that has none", () => {
    const host = mount(
      <Panel.Root>
        <Panel.Body>Acme</Panel.Body>
      </Panel.Root>,
    );
    expect(getComputedStyle(find(host, "section > div")).paddingTop).not.toBe("0px");
  });

  it("leaves its meta out on a phone", async () => {
    await page.viewport(390, 800);
    const host = mount(<Customers />);
    expect(getComputedStyle(find(host, "h2 + span")).display).toBe("none");
    await page.viewport(1280, 800);
  });

  it("reaches its link by Tab, with a focus ring", async () => {
    const host = mount(<Customers />);
    const link = find(host, "a");
    await tabTo(link);
    expect(focusRingOf(link).drawn).toBe(true);
  });

  it.each(
    THEME_MODES.flatMap((theme) => (["base", "sunk"] as const).map((tone) => ({ ...theme, tone }))),
  )("has its words at AA contrast: $tone in $label", ({ name, mode, tone, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Customers tone={tone} />
      </Theme>,
    );
    expectAaContrast(host, `${tone} in ${label}`);
  });
});
