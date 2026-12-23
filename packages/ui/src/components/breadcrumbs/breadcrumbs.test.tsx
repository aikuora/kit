import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Breadcrumbs } from "./index.ts";

afterEach(unmountAll);

function Trail() {
  return (
    <Breadcrumbs.Root>
      <Breadcrumbs.Item href="#systems">Systems</Breadcrumbs.Item>
      <Breadcrumbs.Item>CRM</Breadcrumbs.Item>
    </Breadcrumbs.Root>
  );
}

describe("Breadcrumbs", () => {
  it("is a navigation named Breadcrumb, with an ordered list of places", () => {
    const host = mount(<Trail />);
    expect(find(host, "nav").getAttribute("aria-label")).toBe("Breadcrumb");
    expect(find(host, "nav > ol").children).toHaveLength(2);
  });

  it("links each place above the page, and marks the page itself as the current one", () => {
    const host = mount(<Trail />);
    expect(find(host, "li a[href='#systems']").textContent).toBe("Systems");
    expect(find(host, "[aria-current=page]").textContent).toBe("CRM");
    expect(host.querySelectorAll("a")).toHaveLength(1);
  });

  it("draws a chevron before every place but the first, hidden from a screen reader", () => {
    const host = mount(<Trail />);
    const [first, second] = [...host.querySelectorAll("li svg")];
    expect(getComputedStyle(first!).display).toBe("none");
    expect(getComputedStyle(second!).display).not.toBe("none");
    expect(second!.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws a place with a router's own link through render, and marks one current when told", () => {
    const host = mount(
      <Breadcrumbs.Root>
        <Breadcrumbs.Item render={<a href="/systems" data-router="" />}>Systems</Breadcrumbs.Item>
        <Breadcrumbs.Item current render={<strong />}>
          CRM
        </Breadcrumbs.Item>
      </Breadcrumbs.Root>,
    );
    expect(find(host, "li > a[data-router]").textContent).toBe("Systems");
    expect(find(host, "li > strong[aria-current=page]").textContent).toBe("CRM");
  });

  it("takes a name of the builder's words", () => {
    const host = mount(
      <Breadcrumbs.Root aria-label="Ruta">
        <Breadcrumbs.Item>CRM</Breadcrumbs.Item>
      </Breadcrumbs.Root>,
    );
    expect(find(host, "nav").getAttribute("aria-label")).toBe("Ruta");
  });

  it("reaches a link by Tab, with a focus ring", async () => {
    const host = mount(<Trail />);
    const link = find(host, "a");
    await tabTo(link);
    expect(focusRingOf(link).drawn).toBe(true);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Trail />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
