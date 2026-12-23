import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { KeyCard } from "./index.ts";
import type { KeyCardState } from "./index.ts";

afterEach(unmountAll);

const STATES: readonly KeyCardState[] = ["sealed", "revoking", "missing", "revoked"];
const WORDS: Record<KeyCardState, string> = {
  sealed: "Sealed",
  revoking: "Revoking",
  missing: "No key",
  revoked: "Revoked",
};

function card(state: KeyCardState) {
  return (
    <KeyCard.Root state={state}>
      <KeyCard.Header>
        <KeyCard.Name>Mailer API key</KeyCard.Name>
        {state === "sealed" ? <KeyCard.Masked /> : null}
        <KeyCard.Status>{WORDS[state]}</KeyCard.Status>
      </KeyCard.Header>
      <KeyCard.Details>Entered by you, today at 09:52.</KeyCard.Details>
      <KeyCard.Actions>
        <button type="button">Replace</button>
      </KeyCard.Actions>
    </KeyCard.Root>
  );
}

describe("KeyCard", () => {
  it("never shows the key: dots a screen reader hears as words", () => {
    const host = mount(card("sealed"));
    const dots = [...host.querySelectorAll("span")].find(
      (span) => span.textContent === "●●●● ●●●● ●●●●",
    )!;
    expect(dots.getAttribute("aria-hidden")).toBe("true");
    expect(dots.nextElementSibling!.textContent).toBe("Sealed: it cannot be shown");
    expect(host.textContent).not.toContain("mk_live");
  });

  it("says its state in words after the state's mark", () => {
    const status = (state: KeyCardState) =>
      find(mount(card(state)), "[data-status]").getAttribute("data-status");
    expect(STATES.map(status)).toEqual(["success", "waiting", "failure", "failure"]);
  });

  it("draws a held key raised with a lock, and a missing one as an empty slot with a key", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {card("sealed")}
        {card("missing")}
      </Theme>,
    );
    const [held, empty] = [...host.querySelectorAll("[data-state]")];
    expect(getComputedStyle(held!).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(empty!).backgroundImage).toContain("repeating-linear-gradient");
    const shape = (root: Element) => root.querySelector("svg")!.innerHTML;
    expect(shape(held!)).not.toBe(shape(empty!));
  });

  it.each(THEME_MODES.flatMap((theme) => STATES.map((state) => ({ ...theme, state }))))(
    "has its words at AA contrast: $state in $label",
    ({ name, mode, state, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {card(state)}
        </Theme>,
      );
      expectAaContrast(find(host, "[data-state]"), `${state} in ${label}`);
    },
  );
});
