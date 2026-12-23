import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Status } from "./index.ts";
import type { StatusValue } from "./index.ts";

afterEach(unmountAll);

const STATUSES: readonly StatusValue[] = ["neutral", "success", "failure", "waiting"];
const EVERY = THEME_MODES.flatMap((theme) => STATUSES.map((status) => ({ ...theme, status })));

/** The mark's drawing without its color, as a reader without color would perceive it. */
function shapeOf(status: StatusValue): string {
  return find(mount(<Status.Mark status={status} />), "svg").innerHTML;
}

describe("Status.Mark", () => {
  it("never tells a status by color alone: each draws a shape of its own", () => {
    expect(new Set(STATUSES.map(shapeOf)).size).toBe(STATUSES.length);
  });

  it("is hidden from a screen reader beside words, and an image named by its label alone", () => {
    const quiet = find(mount(<Status.Mark status="success" />), "span");
    expect(quiet.getAttribute("aria-hidden")).toBe("true");
    const named = find(mount(<Status.Mark status="failure" label="HubSpot has no key" />), "span");
    expect(named.getAttribute("role")).toBe("img");
    expect(named.getAttribute("aria-label")).toBe("HubSpot has no key");
  });

  it("grows with its size, and pulses when live unless less motion is asked", () => {
    const small = find(mount(<Status.Mark size="sm" />), "span").getBoundingClientRect();
    const large = find(mount(<Status.Mark size="xl" live />), "span");
    expect(large.getBoundingClientRect().width).toBeGreaterThan(small.width);
    const pulse = find(large, "span");
    expect(getComputedStyle(pulse).animationName).not.toBe("none");
  });

  it.each(EVERY)("draws its shape at 3:1 against its ground: $status in $label", (each) => {
    const host = mount(
      <Theme name={each.name} mode={each.mode}>
        <Status.Mark status={each.status} />
      </Theme>,
    );
    const mark = find(host, "[data-status]");
    const ground = groundOf(mark);
    const ink = over(toRgba(getComputedStyle(mark).color), ground);
    expect(contrastRatio(ink, ground), `${each.status} in ${each.label}`).toBeGreaterThanOrEqual(3);
  });
});

describe("Status.Root", () => {
  it("says the status in words after its mark, both in the status's ink", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Status.Root status="waiting">Waits for you</Status.Root>
      </Theme>,
    );
    const root = find(host, "[data-status=waiting]");
    expect(root.textContent).toBe("Waits for you");
    expect(getComputedStyle(find(root, "[data-status] > span")).color).toBe(
      getComputedStyle(root).color,
    );
    expect(find(root, "span[aria-hidden=true]")).toBeTruthy();
  });

  it("draws another element through render", () => {
    const host = mount(
      <Status.Root status="success" render={<p />}>
        Live
      </Status.Root>,
    );
    expect(find(host, "p[data-status=success]").textContent).toBe("Live");
  });

  it.each(EVERY)("has its words at AA contrast: $status in $label", (each) => {
    const host = mount(
      <Theme name={each.name} mode={each.mode}>
        <Status.Root status={each.status}>Live</Status.Root>
      </Theme>,
    );
    expectAaContrast(host, `${each.status} in ${each.label}`);
  });
});
