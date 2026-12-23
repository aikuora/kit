import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Tabs } from "./index.ts";

afterEach(unmountAll);

function Example({ keepMounted = false }: { keepMounted?: boolean }) {
  return (
    <Tabs.Root defaultValue="preview">
      <Tabs.List aria-label="Example">
        <Tabs.Tab value="preview">Preview</Tabs.Tab>
        <Tabs.Tab value="code">Code</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="preview">The button, drawn.</Tabs.Panel>
      <Tabs.Panel value="code" keepMounted={keepMounted}>
        The button, written.
      </Tabs.Panel>
    </Tabs.Root>
  );
}

const tab = (host: HTMLElement, name: string) =>
  [...host.querySelectorAll<HTMLElement>("[role=tab]")].find((node) => node.textContent === name)!;

describe("Tabs", () => {
  it("is a tab list whose chosen tab shows its panel, and only its panel", () => {
    const host = mount(<Example />);
    expect(find(host, "[role=tablist]").getAttribute("aria-label")).toBe("Example");
    expect(tab(host, "Preview").getAttribute("aria-selected")).toBe("true");
    expect(find(host, "[role=tabpanel]").textContent).toBe("The button, drawn.");
    expect(host.querySelectorAll("[role=tabpanel]")).toHaveLength(1);
  });

  it("shows another panel when its tab is clicked", async () => {
    const host = mount(<Example />);
    await userEvent.click(tab(host, "Code"));
    expect(tab(host, "Code").getAttribute("aria-selected")).toBe("true");
    expect(find(host, "[role=tabpanel]").textContent).toBe("The button, written.");
  });

  it("moves along the tabs with the arrow keys, and shows a tab's panel on Enter", async () => {
    const host = mount(<Example />);
    tab(host, "Preview").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tab(host, "Code"));
    expect(focusRingOf(tab(host, "Code")).drawn).toBe(true);
    await userEvent.keyboard("{Enter}");
    expect(tab(host, "Code").getAttribute("aria-selected")).toBe("true");
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tab(host, "Preview"));
  });

  it("keeps a hidden panel in the document when told to", () => {
    const host = mount(<Example keepMounted />);
    const panels = host.querySelectorAll<HTMLElement>("[role=tabpanel]");
    expect(panels).toHaveLength(2);
    expect(panels[1]?.hidden).toBe(true);
  });

  it.each(THEME_MODES)("has its tabs' words at AA contrast: $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Example />
      </Theme>,
    );
    expectAaContrast(find(host, "[role=tablist]"), `tabs in ${label}`);
  });
});
