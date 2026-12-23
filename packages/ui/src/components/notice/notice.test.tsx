import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Surface } from "../../primitives/surface/index.ts";
import { Theme } from "../../theme/index.ts";
import { Notice } from "./index.ts";
import type { NoticeRootProps } from "./index.ts";

afterEach(unmountAll);

type NoticeStatus = NonNullable<NoticeRootProps["status"]>;
const STATUSES: readonly NoticeStatus[] = ["neutral", "success", "failure", "waiting"];
const TONES = ["none", "base", "sunk"] as const;
const EVERY = THEME_MODES.flatMap((theme) =>
  STATUSES.flatMap((status) => TONES.map((tone) => ({ ...theme, status, tone }))),
);

function blocked(status: NoticeStatus) {
  return (
    <Notice.Root status={status}>
      <Notice.Icon>
        <svg viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="4" fill="currentColor" />
        </svg>
      </Notice.Icon>
      Still approved, but blocked: there is no key to send it with.
    </Notice.Root>
  );
}

describe("Notice", () => {
  it("says its words after a glyph that a screen reader skips, and is not announced", () => {
    const host = mount(blocked("failure"));
    const root = find(host, "[data-status=failure]");
    expect(root.textContent).toBe("Still approved, but blocked: there is no key to send it with.");
    expect(find(root, "span").getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("role")).toBeNull();
    expect(root.getAttribute("aria-live")).toBeNull();
  });

  it("tints its ground with each status apart, and draws its glyph in the status's ink", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {STATUSES.map((status) => (
          <div key={status}>{blocked(status)}</div>
        ))}
      </Theme>,
    );
    const roots = [...host.querySelectorAll("[data-status]")];
    expect(new Set(roots.map((root) => getComputedStyle(root).backgroundColor)).size).toBe(4);
    const failure = find(host, "[data-status=failure]");
    expect(getComputedStyle(find(failure, "span")).color).not.toBe(getComputedStyle(failure).color);
  });

  it.each(EVERY)(
    "has its words at AA and its glyph at 3:1: $status on $tone in $label",
    ({ name, mode, status, tone, label }) => {
      const notice = blocked(status);
      const host = mount(
        <Theme name={name} mode={mode}>
          {tone === "none" ? notice : <Surface tone={tone}>{notice}</Surface>}
        </Theme>,
      );
      expectAaContrast(find(host, "[data-status]"), `${status} on ${tone} in ${label}`);
      const glyph = find(host, "[data-status] > span");
      const ground = groundOf(glyph);
      const ink = over(toRgba(getComputedStyle(glyph).color), ground);
      expect(contrastRatio(ink, ground)).toBeGreaterThanOrEqual(3);
    },
  );
});
