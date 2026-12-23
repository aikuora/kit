import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { ToggleGroup } from "./index.ts";

afterEach(unmountAll);

const OPTIONS = [
  { value: "load", label: "Load" },
  { value: "size", label: "Size" },
  { value: "maturity", label: "Maturity" },
] as const;

const buttonsOf = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>("button")];
const pressed = (host: HTMLElement) =>
  buttonsOf(host).map((button) => button.getAttribute("aria-pressed"));

describe("ToggleGroup", () => {
  it("is a group named by its label of toggle buttons, the first chosen at first", () => {
    const host = mount(<ToggleGroup.Root label="Measure" options={OPTIONS} />);
    const group = find(host, "[role=group]");
    expect(group.getAttribute("aria-label")).toBe("Measure");
    expect(buttonsOf(host).map((button) => button.textContent)).toEqual([
      "Load",
      "Size",
      "Maturity",
    ]);
    expect(pressed(host)).toEqual(["true", "false", "false"]);
  });

  it("chooses by a click, and keeps the chosen one when it is pressed again", async () => {
    const onValueChange = vi.fn<(value: string) => void>();
    const host = mount(
      <ToggleGroup.Root
        label="Measure"
        options={OPTIONS}
        defaultValue="size"
        onValueChange={onValueChange}
      />,
    );
    expect(pressed(host)).toEqual(["false", "true", "false"]);
    await userEvent.click(buttonsOf(host)[2]!);
    expect(onValueChange).toHaveBeenLastCalledWith("maturity");
    expect(pressed(host)).toEqual(["false", "false", "true"]);
    await userEvent.click(buttonsOf(host)[2]!);
    expect(pressed(host)).toEqual(["false", "false", "true"]);
  });

  it("is entered once by Tab, moved through by the arrows, and chooses by Enter or Space", async () => {
    const host = mount(
      <>
        <ToggleGroup.Root label="Measure" options={OPTIONS} />
        <button type="button">After</button>
      </>,
    );
    const [load, size, maturity] = buttonsOf(host);
    await tabTo(load!);
    expect(focusRingOf(load!).drawn).toBe(true);
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(size);
    expect(pressed(host).slice(0, 3)).toEqual(["true", "false", "false"]);
    await userEvent.keyboard("{Enter}");
    expect(pressed(host).slice(0, 3)).toEqual(["false", "true", "false"]);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(document.activeElement).toBe(load);
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(maturity);
    await userEvent.keyboard(" ");
    expect(pressed(host).slice(0, 3)).toEqual(["false", "false", "true"]);
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe("After");
  });

  it("shows the value whoever places it keeps", async () => {
    function Kept() {
      const [value, setValue] = useState("load");
      return (
        <>
          <ToggleGroup.Root
            label="Measure"
            options={OPTIONS}
            value={value}
            onValueChange={setValue}
          />
          <output>{value}</output>
        </>
      );
    }
    const host = mount(<Kept />);
    await userEvent.click(buttonsOf(host)[1]!);
    expect(find(host, "output").textContent).toBe("size");
    expect(pressed(host)).toEqual(["false", "true", "false"]);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <ToggleGroup.Root label="Measure" options={OPTIONS} />
      </Theme>,
    );
    expectAaContrast(find(host, "[role=group]"), label);
  });
});
