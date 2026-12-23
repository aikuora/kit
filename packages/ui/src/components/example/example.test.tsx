import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { CodeBlock } from "../code-block/index.ts";
import { Example } from "./index.ts";

afterEach(() => {
  unmountAll();
  vi.restoreAllMocks();
});

const SOURCE = '<Button.Root variant="primary">Approve</Button.Root>';

function Approve() {
  return (
    <Example.Root title="A button">
      <Example.Preview render={<Theme name="aikuora" />}>
        <Button.Root variant="primary">Approve</Button.Root>
      </Example.Preview>
      <Example.Code>
        <CodeBlock.Pre>
          <code>{SOURCE}</code>
        </CodeBlock.Pre>
      </Example.Code>
    </Example.Root>
  );
}

describe("Example", () => {
  it("is a figure named by its title, the preview shown first, the code kept in the page", () => {
    const host = mount(<Approve />);
    const figure = find(host, "figure");
    expect(find(host, `#${CSS.escape(figure.getAttribute("aria-labelledby")!)}`).textContent).toBe(
      "A button",
    );
    expect(find(host, "[role=tablist]").getAttribute("aria-label")).toBe(
      "A button: preview or code",
    );
    const panels = [...host.querySelectorAll("[role=tabpanel]")] as HTMLElement[];
    expect(panels[0]!.hidden).toBe(false);
    expect(find(panels[0]!, "[data-ui-theme]").textContent).toBe("Approve");
    expect(host.querySelector("pre")).not.toBeNull();
    expect(host.querySelector("button")?.textContent).not.toBe("Copy code");
  });

  it("shows the code on its tab, with a button that copies it and says so", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const host = mount(<Approve />);
    await userEvent.click(find(host, "[role=tab]:nth-child(2)"));
    const copy = [...host.querySelectorAll("button")].find((b) => b.textContent === "Copy code")!;
    await userEvent.click(copy);
    expect(write).toHaveBeenCalledWith(SOURCE);
    await expect.poll(() => find(host, "[role=status]").textContent).toBe("Copied");
    expect(copy.textContent).toBe("Copied");
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Approve />
      </Theme>,
    );
    expectAaContrast(find(host, "figure"), `an example in ${name}, ${mode}`);
  });
});
