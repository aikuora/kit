import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Pill } from "./index.ts";
import type { PillStatus } from "./index.ts";

afterEach(unmountAll);

const STATUSES: readonly PillStatus[] = ["neutral", "success", "failure", "waiting"];

/** The mark without what only draws color, as a reader without color would perceive it. */
function shapeOf(status: PillStatus): string {
  const host = mount(<Pill.Root status={status}>Reviewed</Pill.Root>);
  const mark = find(host, "svg").cloneNode(true) as SVGElement;
  mark.removeAttribute("class");
  return mark.innerHTML;
}

describe("Pill", () => {
  it("is a chip with its status mark and its label", () => {
    const host = mount(<Pill.Root status="success">Approved</Pill.Root>);
    expect(find(host, "span").textContent).toBe("Approved");
    expect(find(host, "svg[role=img]").getAttribute("aria-label")).toBe("Succeeded");
  });

  it("lets a builder word the status for a screen reader", () => {
    const host = mount(
      <Pill.Root status="failure" statusLabel="Refused by policy">
        Refused
      </Pill.Root>,
    );
    expect(find(host, "svg").getAttribute("aria-label")).toBe("Refused by policy");
  });

  it("never shows a status by color alone: each has a mark of its own shape and its own words", () => {
    const shapes = STATUSES.map(shapeOf);
    expect(new Set(shapes).size).toBe(STATUSES.length);
    const labels = STATUSES.map((status) =>
      find(mount(<Pill.Root status={status}>Reviewed</Pill.Root>), "svg").getAttribute(
        "aria-label",
      ),
    );
    expect(new Set(labels).size).toBe(STATUSES.length);
  });

  it("colors the success, the failure and the waiting mark apart", () => {
    const colors = (["success", "failure", "waiting"] as const).map(
      (status) =>
        getComputedStyle(find(mount(<Pill.Root status={status}>Reviewed</Pill.Root>), "svg")).color,
    );
    expect(new Set(colors).size).toBe(3);
  });

  it("draws another element through render", () => {
    const host = mount(
      <Pill.Root render={<a href="/review" />} status="waiting">
        In review
      </Pill.Root>,
    );
    expect(find(host, "a[href='/review']").textContent).toBe("In review");
  });

  it("sets larger text and more room at the md size", () => {
    const small = getComputedStyle(find(mount(<Pill.Root>Reviewed</Pill.Root>), "span"));
    const large = getComputedStyle(find(mount(<Pill.Root size="md">Reviewed</Pill.Root>), "span"));
    expect(parseFloat(large.fontSize)).toBeGreaterThan(parseFloat(small.fontSize));
    expect(parseFloat(large.paddingInlineStart)).toBeGreaterThan(
      parseFloat(small.paddingInlineStart),
    );
  });

  it.each(THEME_MODES.flatMap((theme) => STATUSES.map((status) => ({ ...theme, status }))))(
    "has text at AA contrast: $status in $label",
    ({ name, mode, status, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Pill.Root status={status}>Reviewed</Pill.Root>
        </Theme>,
      );
      expectAaContrast(host, `${status} in ${label}`);
    },
  );
  it.each(THEME_MODES.flatMap((theme) => STATUSES.map((status) => ({ ...theme, status }))))(
    "draws its mark at 3:1 against the pill: $status in $label",
    ({ name, mode, status, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Pill.Root status={status}>Reviewed</Pill.Root>
        </Theme>,
      );
      const ground = groundOf(find(host, "span"));
      const mark = over(toRgba(getComputedStyle(find(host, "svg")).color), ground);
      expect(contrastRatio(mark, ground), `${status} in ${label}`).toBeGreaterThanOrEqual(3);
    },
  );
});
