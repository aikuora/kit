import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Steps } from "./index.ts";

afterEach(unmountAll);

function Revoking({ direction }: { direction?: "across" | "down" }) {
  return (
    <Steps.Root direction={direction}>
      <Steps.Item state="done">
        <Steps.Title>New calls stopped</Steps.Title>
        <Steps.Detail>10:03:12</Steps.Detail>
      </Steps.Item>
      <Steps.Item state="current">
        <Steps.Title>Calls already on their way: 1 of 2 ended</Steps.Title>
        <Steps.Action>
          <button type="button">Review</button>
        </Steps.Action>
      </Steps.Item>
      <Steps.Item state="todo" stateLabel="Not yet:">
        <Steps.Title>Confirmed</Steps.Title>
      </Steps.Item>
    </Steps.Root>
  );
}

describe("Steps", () => {
  it("is an ordered list whose current step is marked as such", () => {
    const host = mount(<Revoking />);
    const items = [...find(host, "ol").children];
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.getAttribute("aria-current"))).toEqual([null, "step", null]);
  });

  it("says each step's state before its words, in the builder's words when given", () => {
    const words = [...mount(<Revoking />).querySelectorAll("li")].map((item) => item.textContent);
    expect(words).toEqual([
      "Done:New calls stopped10:03:12",
      "Current step:Calls already on their way: 1 of 2 endedReview",
      "Not yet:Confirmed",
    ]);
  });

  it("marks a done step with a tick, and numbers the others in order", () => {
    const host = mount(<Revoking />);
    expect(find(host, "li:first-child [data-status=success]")).toBeTruthy();
    const numbers = [...host.querySelectorAll("li:not(:first-child) span[aria-hidden] > span")].map(
      (marker) => getComputedStyle(marker, "::before").content,
    );
    expect(numbers).toEqual(["counter(step)", "counter(step)"]);
    expect(getComputedStyle(find(host, "ol")).counterReset).toBe("step 0");
  });

  it("raises the current step across, and hangs the steps from a rail down", () => {
    const across = mount(
      <Theme name="aikuora" mode="dark">
        <Revoking />
      </Theme>,
    );
    const [done, current] = [...across.querySelectorAll("li")];
    expect(getComputedStyle(current!).backgroundColor).not.toBe(
      getComputedStyle(done!).backgroundColor,
    );
    const down = mount(<Revoking direction="down" />);
    const rails = [...down.querySelectorAll("li > span:first-child")].map(
      (rail) => getComputedStyle(rail).display,
    );
    expect(rails).toEqual(["block", "block", "none"]);
  });

  it.each(
    THEME_MODES.flatMap((theme) => (["across", "down"] as const).map((d) => ({ ...theme, d }))),
  )("has its words at AA contrast: $d in $label", ({ name, mode, d, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Revoking direction={d} />
      </Theme>,
    );
    expectAaContrast(host, `${d} in ${label}`);
  });
});
