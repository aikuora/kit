import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { FocusLayout } from "./index.ts";

afterEach(unmountAll);

function Approval({ name = "aikuora", mode = "dark" as "dark" | "light", tall = false }) {
  return (
    <Theme name={name} mode={mode}>
      <FocusLayout.Root>
        <FocusLayout.Header>
          <FocusLayout.Back href="#overview">Back to Overview</FocusLayout.Back>
          <FocusLayout.Context>AndesCRM · Approval</FocusLayout.Context>
          <FocusLayout.End>Lucía Fernández</FocusLayout.End>
        </FocusLayout.Header>
        <FocusLayout.Body>
          <FocusLayout.Heading>
            <FocusLayout.Eyebrow>Version 1 asks</FocusLayout.Eyebrow>
            <FocusLayout.Title>Let AndesCRM’s AI send emails through Mailer?</FocusLayout.Title>
            <FocusLayout.Lead>It sends the recipient, subject and text.</FocusLayout.Lead>
          </FocusLayout.Heading>
          <FocusLayout.Section style={tall ? { height: "3000px" } : undefined}>
            <FocusLayout.SectionTitle>What it would do</FocusLayout.SectionTitle>
            <p>An email really leaves.</p>
          </FocusLayout.Section>
        </FocusLayout.Body>
        <FocusLayout.Footer>
          <FocusLayout.Note>You’ll sign in again to confirm it’s you.</FocusLayout.Note>
          <FocusLayout.Actions>
            <button type="button">Not now</button>
            <button type="button">Approve</button>
          </FocusLayout.Actions>
        </FocusLayout.Footer>
      </FocusLayout.Root>
    </Theme>
  );
}

describe("FocusLayout", () => {
  it("is a page of one task: a header, a main column with one h1, and its sections named", () => {
    const host = mount(<Approval />);
    expect(find(host, "header a[href='#overview']")).toBeTruthy();
    expect(host.querySelectorAll("main h1")).toHaveLength(1);
    expect(find(host, "main section h2").textContent).toBe("What it would do");
  });

  it("keeps the context in the middle of its header, with or without a way back", () => {
    const host = mount(<Approval />);
    const header = find(host, "header").getBoundingClientRect();
    const context = find(host, "header > div").getBoundingClientRect();
    expect(
      Math.abs((context.left + context.right) / 2 - (header.left + header.right) / 2),
    ).toBeLessThan(2);
  });

  it("keeps the way back's words for a screen reader on a phone, where only the cross shows", async () => {
    await page.viewport(390, 800);
    const host = mount(<Approval />);
    const words = find(host, "header a span");
    expect(words.textContent).toBe("Back to Overview");
    expect(words.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    expect(find(host, "header a svg").getAttribute("aria-hidden")).toBe("true");
    await page.viewport(1280, 800);
  });

  it("holds the decision at the foot of the screen while the column scrolls", async () => {
    await page.viewport(1280, 800);
    const host = mount(<Approval tall />);
    const footer = find(host, "main + div");
    expect(getComputedStyle(footer).position).toBe("sticky");
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight + 1);
  });

  it("reaches the way back by Tab, with a focus ring", async () => {
    const host = mount(<Approval />);
    const back = find(host, "header a");
    await tabTo(back);
    expect(focusRingOf(back).drawn).toBe(true);
  });

  it("widens its column when asked", () => {
    const narrow = mount(<FocusLayout.Body render={<div />}>A</FocusLayout.Body>);
    const wide = mount(
      <FocusLayout.Body render={<div />} wide>
        A
      </FocusLayout.Body>,
    );
    expect(Number.parseFloat(getComputedStyle(find(wide, "div")).maxWidth)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(find(narrow, "div")).maxWidth),
    );
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(<Approval name={name} mode={mode} />);
    expectAaContrast(host, label);
  });
});
