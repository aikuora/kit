import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Trail } from "./index.ts";

afterEach(unmountAll);

function Sent() {
  return (
    <Trail.Root>
      <Trail.Step label="Asked by">Ana Souza</Trail.Step>
      <Trail.Step label="Approved by">Ana Souza</Trail.Step>
      <Trail.Step status="success">Mailer accepted it</Trail.Step>
      <Trail.Step status="failure">Stopped: no key</Trail.Step>
    </Trail.Root>
  );
}

describe("Trail", () => {
  it("reads as its steps in order, each label before its words", () => {
    expect(find(mount(<Sent />), "div").textContent).toBe(
      "Asked by Ana SouzaApproved by Ana SouzaMailer accepted itStopped: no key",
    );
  });

  it("joins the steps with chevrons hidden from a screen reader, none before the first", () => {
    const chevrons = [...mount(<Sent />).querySelectorAll("svg")];
    expect(chevrons.every((chevron) => chevron.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(chevrons.map((chevron) => getComputedStyle(chevron).display)).toEqual([
      "none",
      "block",
      "block",
      "block",
    ]);
  });

  it("says how a step ended in its status's ink", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Sent />
      </Theme>,
    );
    const words = [...host.querySelectorAll("div > span > span > span:last-child")].map(
      (span) => getComputedStyle(span).color,
    );
    expect(new Set(words).size).toBe(3);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Sent />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
