import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { ArrowRightGlyph, SendGlyph } from "../../primitives/icon/index.ts";
import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Composer } from "./index.ts";

afterEach(unmountAll);

const HELD = "The assistant is working on its answer…";

function composer(props: Composer.RootProps = {}) {
  return (
    <Composer.Root style={{ width: "480px" }} {...props}>
      <Composer.Input placeholder="Ask the assistant to book a meeting" />
      <Composer.Send />
    </Composer.Root>
  );
}

const field = (host: HTMLElement) => find(host, "textarea") as HTMLTextAreaElement;
const send = (host: HTMLElement) => find(host, "button");

describe("Composer", () => {
  it("names its field and its button, which shows a glyph alone", () => {
    const host = mount(composer());
    expect(field(host).getAttribute("aria-label")).toBe("Message");
    expect(send(host).getAttribute("aria-label")).toBe("Send");
    expect(send(host).querySelector("svg")).not.toBeNull();
    expect(field(host).rows).toBe(2);
  });

  it("draws an arrow on its button, unless given another glyph", () => {
    const drawn = (host: HTMLElement) => find(host, "svg").innerHTML;
    const arrow = drawn(mount(<ArrowRightGlyph />));
    const plane = drawn(mount(<SendGlyph />));
    expect(drawn(send(mount(composer())))).toBe(arrow);
    const own = mount(
      <Composer.Root>
        <Composer.Input />
        <Composer.Send>
          <SendGlyph />
        </Composer.Send>
      </Composer.Root>,
    );
    expect(drawn(send(own))).toBe(plane);
  });

  it("sends what was written, trimmed, then empties itself", async () => {
    const onSend = vi.fn();
    const host = mount(composer({ onSend }));
    await userEvent.type(field(host), "  Book the design review{Enter}on Friday  ");
    await userEvent.click(send(host));
    expect(onSend).toHaveBeenCalledExactlyOnceWith("Book the design review\non Friday");
    await expect.poll(() => field(host).value).toBe("");
  });

  it("turns its button off while the message is empty or only spaces", async () => {
    const onSend = vi.fn();
    const host = mount(composer({ onSend }));
    expect(send(host).hasAttribute("disabled")).toBe(true);
    await userEvent.type(field(host), "   ");
    expect(send(host).hasAttribute("disabled")).toBe(true);
    await userEvent.type(field(host), "x");
    expect(send(host).hasAttribute("disabled")).toBe(false);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("held, turns the field and the button off and says why in the field", () => {
    const onSend = vi.fn();
    const host = mount(composer({ held: HELD, defaultValue: "Book it", onSend }));
    expect(field(host).disabled).toBe(true);
    expect(field(host).placeholder).toBe(HELD);
    expect(send(host).hasAttribute("disabled")).toBe(true);
    (find(host, "form") as HTMLFormElement).requestSubmit();
    expect(onSend).not.toHaveBeenCalled();
  });

  it("follows a value kept outside, which a suggestion can fill", async () => {
    const sent: string[] = [];
    function Kept() {
      const [draft, setDraft] = useState("");
      return (
        <>
          <button type="button" onClick={() => setDraft("List my meetings")}>
            Suggest
          </button>
          {composer({ value: draft, onValueChange: setDraft, onSend: (m) => sent.push(m) })}
        </>
      );
    }
    const host = mount(<Kept />);
    await userEvent.click(find(host, "button[type=button]"));
    expect(field(host).value).toBe("List my meetings");
    await userEvent.click(find(host, "button[type=submit]"));
    expect(sent).toEqual(["List my meetings"]);
    expect(field(host).value).toBe("List my meetings");
  });

  it("is reached by the keyboard, field then button, each with a ring", async () => {
    const host = mount(composer({ defaultValue: "Book it" }));
    await tabTo(field(host));
    expect(focusRingOf(field(host)).drawn).toBe(true);
    await userEvent.tab();
    expect(document.activeElement).toBe(send(host));
    expect(focusRingOf(send(host)).drawn).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => field(host).value).toBe("");
  });

  it("sets its button at the field's foot, at the end", () => {
    const host = mount(composer());
    const [box, button] = [field(host), send(host)].map((el) => el.getBoundingClientRect());
    expect(button!.left).toBeGreaterThan(box!.right);
    expect(button!.bottom).toBeCloseTo(box!.bottom, 0);
  });

  it.each(THEME_MODES.flatMap((theme) => [false, true].map((held) => ({ ...theme, held }))))(
    "has its words, and the reason it is held, at AA contrast, held: $held, in $label",
    ({ name, mode, held, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {composer(held ? { held: HELD } : { defaultValue: "Book the design review" })}
        </Theme>,
      );
      const input = field(host);
      const ink = getComputedStyle(input, held ? "::placeholder" : null).color;
      const ground = groundOf(input);
      const ratio = contrastRatio(over(toRgba(ink), ground), ground);
      expect(ratio, `the field's words in ${label}`).toBeGreaterThanOrEqual(4.5);
      if (!held) {
        expectAaContrast(find(host, "form"), label);
      }
    },
  );
});
