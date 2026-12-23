import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { ApprovalCard } from "./index.ts";
import type { ApprovalCardState } from "./index.ts";

afterEach(unmountAll);

const STATES: readonly ApprovalCardState[] = [
  "waiting",
  "approving",
  "approved",
  "rejected",
  "expired",
];

const REQUEST = "create_event · POST https://api.calendar.example/v1/events";

function card(state: ApprovalCardState, onAnswer = () => {}, detailsOpen = false) {
  return (
    <ApprovalCard.Root state={state} style={{ width: "560px" }}>
      <ApprovalCard.Header>
        <ApprovalCard.Icon>
          <svg />
        </ApprovalCard.Icon>
        <ApprovalCard.Status>Waiting for your approval</ApprovalCard.Status>
        <ApprovalCard.Title>Let the assistant write to your calendar?</ApprovalCard.Title>
      </ApprovalCard.Header>
      <ApprovalCard.Lead>It sends exactly this, and nothing else:</ApprovalCard.Lead>
      <ApprovalCard.Body>
        <ApprovalCard.Value name="title" travel="Sent in the request’s body">
          {'"Design review"'}
        </ApprovalCard.Value>
        <ApprovalCard.Value name="attendees" travel="Sent in the request’s body">
          {'["ana@example.com","li@example.com"]'}
        </ApprovalCard.Value>
        <ApprovalCard.Details defaultOpen={detailsOpen}>{REQUEST}</ApprovalCard.Details>
        <ApprovalCard.Answers>
          <ApprovalCard.Reject onClick={onAnswer} />
          <ApprovalCard.Approve onClick={onAnswer} />
        </ApprovalCard.Answers>
      </ApprovalCard.Body>
      <ApprovalCard.Note>Only you can answer. Nothing is sent until you approve.</ApprovalCard.Note>
    </ApprovalCard.Root>
  );
}

const buttons = (host: HTMLElement) =>
  [...host.querySelectorAll("button")].filter((button) => !button.hasAttribute("aria-expanded"));

describe("ApprovalCard", () => {
  it("is an article named by its question, which opens on the question and the values that leave", () => {
    const host = mount(card("waiting"));
    const article = find(host, "article");
    const title = find(host, "h3");
    expect(article.getAttribute("aria-labelledby")).toBe(title.id);
    const order = [...article.querySelectorAll("h3, dl, button")].map((el) => el.tagName);
    expect(order.slice(0, 2)).toEqual(["H3", "DL"]);
  });

  it("folds the request's detail under a closed line, which the keyboard opens with a ring", async () => {
    const host = mount(card("waiting"));
    expect(host.textContent).not.toContain("api.calendar.example");
    const details = find(host, "button[aria-expanded]");
    expect(details.textContent).toContain("Details");
    await tabTo(details);
    expect(focusRingOf(details).drawn).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => details.getAttribute("aria-expanded")).toBe("true");
    const line = find(host, "p[class*='font-code']");
    expect(line.textContent).toBe(REQUEST);
  });

  it("shows each value exactly as it leaves, in a well, under its name in the code font", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {card("waiting")}
      </Theme>,
    );
    const [first] = [...host.querySelectorAll("dl")];
    const value = find(first!, "dd");
    expect(value.textContent).toBe('"Design review"');
    expect(getComputedStyle(value).whiteSpace).toBe("pre-wrap");
    expect(getComputedStyle(first!).boxShadow).toContain("inset");
    const name = find(first!, "dt > span");
    expect(name.textContent).toBe("title");
    expect(getComputedStyle(name).fontFamily).toBe(getComputedStyle(value).fontFamily);
    expect(find(first!, "dt").textContent).toBe("title · Sent in the request’s body");
  });

  it("keeps a long value whole on a phone, breaking it inside its well", async () => {
    await page.viewport(390, 800);
    const host = mount(
      <ApprovalCard.Root style={{ width: "340px" }}>
        <ApprovalCard.Value name="text">{`"${"x".repeat(120)}"`}</ApprovalCard.Value>
      </ApprovalCard.Root>,
    );
    const well = find(host, "dl");
    expect(well.scrollWidth).toBeLessThanOrEqual(well.clientWidth);
    await page.viewport(1280, 800);
  });

  it("says each state in words after its mark: waiting, waiting, success, none, none", () => {
    const status = (state: ApprovalCardState) =>
      find(mount(card(state)), "[role=status]").getAttribute("data-status");
    expect(STATES.map(status)).toEqual(["waiting", "waiting", "success", "neutral", "neutral"]);
  });

  it("offers its answers only while it can be answered, and a shield on its note", () => {
    const answers = (state: ApprovalCardState) => {
      const host = mount(card(state));
      return [
        buttons(host).length,
        find(host, "article > p:last-child").querySelector("svg") !== null,
      ];
    };
    expect(STATES.map(answers)).toEqual([
      [2, true],
      [2, true],
      [0, false],
      [0, false],
      [0, false],
    ]);
  });

  it("while approving, turns the approval and turns the rejection off", () => {
    const host = mount(card("approving"));
    const [reject, approve] = buttons(host);
    expect(approve!.getAttribute("aria-busy")).toBe("true");
    expect(approve!.querySelector("svg")).not.toBeNull();
    expect(reject!.hasAttribute("disabled")).toBe(true);
  });

  it("answers with a click on either button", async () => {
    const onAnswer = vi.fn();
    const host = mount(card("waiting", onAnswer));
    for (const button of buttons(host)) {
      await userEvent.click(button);
    }
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });

  it("tints its mark while it waits, and leaves an edge alone once answered", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {card("waiting")}
        {card("approved")}
      </Theme>,
    );
    const [open, settled] = [...host.querySelectorAll("article > div > span[aria-hidden]")];
    expect(getComputedStyle(open!).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(settled!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });

  it("sets its answers at the end of their line when wide, and sharing it on a phone", async () => {
    const wide = mount(card("waiting"));
    const [reject, approve] = buttons(wide).map((button) => button.getBoundingClientRect());
    const body = find(wide, "article").getBoundingClientRect();
    expect(approve!.right).toBeGreaterThan(body.right - 40);
    expect(reject!.right).toBeLessThan(approve!.left);
    unmountAll();
    await page.viewport(390, 800);
    const narrow = mount(card("waiting"));
    const [left, right] = buttons(narrow).map((button) => button.getBoundingClientRect().width);
    expect(left).toBeCloseTo(right!, 0);
    await page.viewport(1280, 800);
  });

  it.each(THEME_MODES.flatMap((theme) => STATES.map((state) => ({ ...theme, state }))))(
    "has its words at AA contrast, its detail open: $state in $label",
    ({ name, mode, state, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {card(state, () => {}, true)}
        </Theme>,
      );
      const article = find(host, "article");
      // WCAG asks no contrast of a control that is turned off, as the answers are while approving.
      if (state === "approving") {
        find(article, "article > div > div:last-child").remove();
      }
      expectAaContrast(article, `${state} in ${label}`);
    },
  );
});
