import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { sameColor } from "../../testing/states.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { AgentTurn } from "./index.ts";

afterEach(unmountAll);

function turn() {
  return (
    <AgentTurn.Root style={{ width: "480px" }}>
      <AgentTurn.Mark />
      <AgentTurn.Content>
        <AgentTurn.Name>Assistant</AgentTurn.Name>
        <AgentTurn.Text>{"You have two meetings:\n1. Design review\n2. Standup"}</AgentTurn.Text>
        <AgentTurn.Text>Want me to book a third?</AgentTurn.Text>
      </AgentTurn.Content>
    </AgentTurn.Root>
  );
}

const box = (element: Element) => element.getBoundingClientRect();

describe("AgentTurn", () => {
  it("draws its round accent mark, a spark, hidden from a screen reader", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {turn()}
        <span data-probe style={{ backgroundColor: "var(--ui-accent)" }} />
      </Theme>,
    );
    const mark = find(host, "[aria-hidden=true]");
    expect(mark.querySelector("svg")).not.toBeNull();
    expect(getComputedStyle(mark).borderTopLeftRadius).not.toBe("0px");
    const accent = getComputedStyle(find(host, "[data-probe]")).backgroundColor;
    expect(sameColor(getComputedStyle(mark).backgroundColor, accent)).toBe(true);
  });

  it("sets its name and every piece of the turn in one column beside the mark", () => {
    const host = mount(turn());
    const mark = find(host, "[aria-hidden=true]");
    const [first, second] = [...host.querySelectorAll("p")];
    const name = find(host, "span:not([aria-hidden])");
    expect(box(name).left).toBeGreaterThan(box(mark).right);
    expect(box(first!).left).toBeCloseTo(box(name).left, 0);
    expect(box(first!).top).toBeGreaterThan(box(name).bottom);
    expect(box(second!).top).toBeGreaterThan(box(first!).bottom);
    expect(getComputedStyle(first!).whiteSpace).toBe("pre-wrap");
  });

  it("takes another glyph for its mark", () => {
    const host = mount(
      <AgentTurn.Mark>
        <svg data-glyph="own" />
      </AgentTurn.Mark>,
    );
    expect(host.querySelectorAll("svg")).toHaveLength(1);
    expect(find(host, "svg").dataset["glyph"]).toBe("own");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {turn()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
