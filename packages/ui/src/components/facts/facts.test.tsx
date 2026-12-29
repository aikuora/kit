import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Facts } from "./index.ts";

afterEach(unmountAll);

function effect() {
  return (
    <Facts.Root>
      <Facts.Item>
        <Facts.Label>Writes to</Facts.Label>
        <Facts.Value mono>/srv/notes/2026</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Runs as</Facts.Label>
        <Facts.Value>Notes service</Facts.Value>
      </Facts.Item>
    </Facts.Root>
  );
}

describe("Facts", () => {
  it("is a description list of items, each a label and its value", () => {
    const host = mount(effect());
    const list = find(host, "dl");
    expect(list.querySelectorAll("div > dt + dd")).toHaveLength(2);
    expect(find(host, "dt").textContent).toBe("Writes to");
    expect(find(host, "dd").textContent).toBe("/srv/notes/2026");
  });

  it("sets a mono value in the code font and any other in the interface font", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {effect()}
      </Theme>,
    );
    const [mono, plain] = host.querySelectorAll("dd");
    expect(getComputedStyle(mono!).fontFamily).toContain("Fragment Mono");
    expect(getComputedStyle(plain!).fontFamily).toContain("Hanken Grotesk");
  });

  it("draws another element through render on every part", () => {
    const host = mount(
      <Facts.Root render={<section />}>
        <Facts.Item render={<article />}>
          <Facts.Label render={<h3 />}>Writes to</Facts.Label>
          <Facts.Value render={<p />}>/srv/notes</Facts.Value>
        </Facts.Item>
      </Facts.Root>,
    );
    expect(find(host, "section > article > h3 + p")).toBeTruthy();
  });

  it("keeps the browser's own margins off its parts", () => {
    const host = mount(effect());
    expect(getComputedStyle(find(host, "dd")).marginLeft).toBe("0px");
    expect(getComputedStyle(find(host, "dl")).marginTop).toBe("0px");
  });

  it.each(THEME_MODES)("has text at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {effect()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});

describe("Facts, as a table", () => {
  function request() {
    return (
      <Facts.Root layout="table">
        <Facts.Item>
          <Facts.Label>Tool</Facts.Label>
          <Facts.Value mono>send_email</Facts.Value>
        </Facts.Item>
        <Facts.Item>
          <Facts.Label>Request</Facts.Label>
          <Facts.Value mono>POST https://api.mailer.com/v1/messages</Facts.Value>
        </Facts.Item>
      </Facts.Root>
    );
  }

  it("sets each label beside its value, in rows, on a wide screen, and stacks them on a phone", async () => {
    const before = { width: window.innerWidth, height: window.innerHeight };
    await page.viewport(390, 800);
    const phone = mount(request());
    expect(find(phone, "dd").getBoundingClientRect().top).toBeGreaterThan(
      find(phone, "dt").getBoundingClientRect().bottom - 1,
    );
    unmountAll();
    await page.viewport(1024, 800);
    const host = mount(<div style={{ width: 700 }}>{request()}</div>);
    const [label, value] = [find(host, "dt"), find(host, "dd")];
    expect(value.getBoundingClientRect().left).toBeGreaterThan(label.getBoundingClientRect().right);
    expect(Math.round(value.getBoundingClientRect().top)).toBe(
      Math.round(label.getBoundingClientRect().top),
    );
    const values = [...host.querySelectorAll("dd")].map((dd) => dd.getBoundingClientRect().left);
    expect(new Set(values).size).toBe(1);
    await page.viewport(before.width, before.height);
  });

  it("keeps its values in the code font, a size smaller", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {request()}
      </Theme>,
    );
    expect(getComputedStyle(find(host, "dd")).fontFamily).toContain("Fragment Mono");
    expect(getComputedStyle(find(host, "dd")).fontSize).toBe("13px");
  });

  it.each(THEME_MODES)("has text at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {request()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});

describe("Facts, in rows", () => {
  function account(email = "name@example.com") {
    return (
      <Facts.Root layout="row" style={{ width: "300px" }}>
        <Facts.Item>
          <Facts.Label>Email</Facts.Label>
          <Facts.Value>{email}</Facts.Value>
        </Facts.Item>
        <Facts.Item>
          <Facts.Label>Your role</Facts.Label>
          <Facts.Value>Owner</Facts.Value>
        </Facts.Item>
      </Facts.Root>
    );
  }
  const box = (element: Element) => element.getBoundingClientRect();

  it.each([1280, 390])(
    "sets each name at the start and its value at the end at %ipx",
    async (width) => {
      await page.viewport(width, 844);
      const host = mount(account());
      const list = box(find(host, "dl"));
      for (const item of host.querySelectorAll("dl > div")) {
        const [name, value] = [box(find(item, "dt")), box(find(item, "dd"))];
        expect(name.left).toBe(list.left);
        expect(value.right).toBe(list.right);
        expect(name.top).toBe(value.top);
      }
      await page.viewport(1280, 800);
    },
  );

  it("breaks a value that does not fit beside its name, and keeps it whole", () => {
    const host = mount(account(`${"a".repeat(60)}@example.com`));
    const list = box(find(host, "dl"));
    const [name, value] = [box(find(host, "dt")), box(find(host, "dd"))];
    expect(value.left).toBeGreaterThanOrEqual(name.right);
    expect(value.right).toBe(list.right);
    expect(value.height).toBeGreaterThan(name.height);
  });
});
