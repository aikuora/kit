import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { ChatMessage } from "./index.ts";

afterEach(unmountAll);

function message(unsent = false) {
  return (
    <ChatMessage.Root unsent={unsent} style={{ width: "480px" }}>
      <ChatMessage.Text>{"Book the design review\non Friday at 10:00"}</ChatMessage.Text>
      <ChatMessage.Unsent />
    </ChatMessage.Root>
  );
}

describe("ChatMessage", () => {
  it("sits at the end of the line, on a raised bubble, its line breaks kept", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {message()}
      </Theme>,
    );
    const root = find(host, "[data-ui-theme] > div");
    const bubble = find(host, "p");
    expect(bubble.getBoundingClientRect().right).toBeCloseTo(root.getBoundingClientRect().right, 0);
    expect(bubble.getBoundingClientRect().width).toBeLessThan(root.getBoundingClientRect().width);
    expect(getComputedStyle(bubble).whiteSpace).toBe("pre-wrap");
    expect(getComputedStyle(bubble).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("tells a screen reader who wrote it, which the page shows only by its place", () => {
    const host = mount(message());
    expect(find(host, "p").textContent).toBe(
      "You said: Book the design review\non Friday at 10:00",
    );
    const hidden = find(host, "p > span");
    expect(hidden.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  it("says a message never sent in words after the failure's mark, and nothing once sent", () => {
    const sent = mount(message());
    expect(sent.querySelector("[data-status]")).toBeNull();
    const unsent = mount(message(true));
    const status = find(unsent, "[data-status]");
    expect(status.getAttribute("data-status")).toBe("failure");
    expect(status.textContent).toBe("Not sent");
    expect(find(unsent, "[data-unsent]")).toBeTruthy();
  });

  it("takes the words of its own language", () => {
    const host = mount(
      <ChatMessage.Root unsent>
        <ChatMessage.Text label="Dijiste">Reserva la sala</ChatMessage.Text>
        <ChatMessage.Unsent>No enviado</ChatMessage.Unsent>
      </ChatMessage.Root>,
    );
    expect(host.textContent).toBe("Dijiste: Reserva la salaNo enviado");
  });

  it.each(THEME_MODES.flatMap((theme) => [false, true].map((unsent) => ({ ...theme, unsent }))))(
    "has its words at AA contrast, unsent: $unsent, in $label",
    ({ name, mode, unsent, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {message(unsent)}
        </Theme>,
      );
      expectAaContrast(host, label);
    },
  );
});
