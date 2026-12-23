import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { mount, unmountAll } from "../testing/mount.tsx";
import { find, tokenAt } from "../testing/read.ts";
import { sameColor } from "../testing/states.ts";
import { Theme } from "../theme/index.ts";
import { cn } from "../utils/cn.ts";
import { fieldSurface } from "./field/index.ts";
import * as glyphs from "./icon/index.ts";
import { caption, fieldLabel, groupLabel } from "./label/index.ts";
import { message } from "./message/index.ts";
import { optionRow } from "./option/index.ts";
import { overlaySurface } from "./overlay/index.ts";
import { scrim } from "./scrim/index.ts";
import { statusInk, statusTint } from "./status/index.ts";
import { tile } from "./tile/index.ts";
import { track } from "./track/index.ts";
import { segment, segmentedGroup } from "./segmented/index.ts";
import { separator } from "./separator/index.ts";

afterEach(unmountAll);

/** Draws `element` in Aikuora's dark theme and returns the first element under the theme. */
function draw(element: React.ReactElement): HTMLElement {
  return find(
    mount(
      <Theme name="aikuora" mode="dark">
        {element}
      </Theme>,
    ),
    "[data-ui-theme] > *",
  );
}

const style = (element: Element) => getComputedStyle(element);

describe("the glyphs", () => {
  it("are hidden from a screen reader and drawn in the text's color", () => {
    for (const [name, Glyph] of Object.entries(glyphs)) {
      const svg = draw(
        <span style={{ color: "rgb(1, 2, 3)" }}>
          <Glyph />
        </span>,
      ).querySelector("svg")!;
      expect(svg.getAttribute("aria-hidden"), name).toBe("true");
      expect(svg.getAttribute("focusable"), name).toBe("false");
      expect(getComputedStyle(svg).color, name).toBe("rgb(1, 2, 3)");
    }
  });
});

describe("the field surface", () => {
  it("draws the theme's field edge and ground, a well's shadow and a control's height", () => {
    const field = draw(<input aria-label="Name" className={fieldSurface({ size: "sm" })} />);
    expect(style(field).borderTopWidth).toBe("1px");
    expect(style(field).height).toBe(tokenAt(field, "--ui-control-sm"));
    expect(style(field).boxShadow).not.toBe("none");
  });

  it("bare, keeps the field's type and height on the surface it sits on, with no edge or ring", () => {
    const field = draw(<div className={fieldSurface({ size: "lg", bare: true })} />);
    expect(style(field).height).toBe(tokenAt(field, "--ui-control-lg"));
    expect(style(field).borderTopStyle).toBe("none");
    expect(style(field).boxShadow).toBe("none");
    expect(style(field).outlineStyle).toBe("none");
  });
});

describe("the field surface's states", () => {
  it("draws a refused field's edge in the failure's ink, under the pointer too", async () => {
    const field = draw(<input aria-label="Name" aria-invalid="true" className={fieldSurface()} />);
    const failure = tokenAt(field, "--ui-status-bad-ink");
    expect(sameColor(style(field).borderTopColor, failure)).toBe(true);
    await userEvent.hover(field);
    expect(sameColor(style(field).borderTopColor, failure)).toBe(true);
  });

  it("lays a disabled field flat on the disabled fill, its words muted, its edge still", async () => {
    const field = draw(<input aria-label="Name" disabled className={fieldSurface()} />);
    expect(sameColor(style(field).color, tokenAt(field, "--ui-text-disabled"))).toBe(true);
    // Tailwind writes "no shadow" as a stack of clear ones.
    expect(style(field).boxShadow.replaceAll("rgba(0, 0, 0, 0) 0px 0px 0px 0px", "")).toMatch(
      /^[\s,]*$/,
    );
    expect(style(field).cursor).toBe("not-allowed");
    const edge = style(field).borderTopColor;
    await userEvent.hover(field, { force: true });
    expect(style(field).borderTopColor).toBe(edge);
  });
});

describe("the field's label and the message under a control", () => {
  it("names a control in the ink at a medium weight, and says a hint quieter and smaller", () => {
    const label = draw(<label className={fieldLabel}>API key</label>);
    const hint = draw(<p className={message().root()}>Sealed in this browser.</p>);
    expect(style(label).fontWeight).toBe(tokenAt(label, "--ui-weight-medium"));
    expect(sameColor(style(label).color, tokenAt(label, "--ui-ink"))).toBe(true);
    expect(sameColor(style(hint).color, tokenAt(hint, "--ui-muted"))).toBe(true);
    expect(Number.parseFloat(style(hint).fontSize)).toBeLessThan(
      Number.parseFloat(style(label).fontSize),
    );
  });

  it("says an error in the ink, after a mark in the failure's ink", () => {
    const slots = message({ tone: "error" });
    const error = draw(
      <p className={slots.root()}>
        <glyphs.AlertGlyph className={slots.mark()} />
        <span>Too short.</span>
      </p>,
    );
    expect(sameColor(style(error).color, tokenAt(error, "--ui-ink"))).toBe(true);
    const mark = find(error, "svg");
    expect(sameColor(style(mark).color, tokenAt(error, "--ui-status-bad-ink"))).toBe(true);
  });
});

describe("the overlay surface and the scrim", () => {
  it("lift a floating part above the page, and cover the page behind a modal one", () => {
    const box = draw(<div className={cn(...overlaySurface)}>A menu</div>);
    expect(style(box).boxShadow).not.toBe("none");
    expect(style(box).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    const cover = draw(<div className={cn(...scrim)} />);
    expect(style(cover).position).toBe("fixed");
    expect(style(cover).zIndex).toBe("50");
  });
});

describe("the option row", () => {
  it("is lit while it is highlighted, and roomier in a palette than in a menu", () => {
    const resting = draw(<div className={optionRow()}>Newest first</div>);
    const lit = draw(
      <div data-highlighted="" className={optionRow()}>
        Newest first
      </div>,
    );
    expect(style(lit).backgroundColor).not.toBe(style(resting).backgroundColor);
    const roomy = draw(<div className={optionRow({ density: "roomy" })}>Start</div>);
    expect(Number.parseFloat(style(roomy).minHeight)).toBeGreaterThan(
      Number.parseFloat(style(resting).minHeight),
    );
  });
});

describe("the labels and the separator", () => {
  it("draw a group's label and a margin's caption quieter than the rows, and a hairline rule", () => {
    const label = draw(<p className={groupLabel}>Sort by</p>);
    const title = draw(<p className={caption}>Guides</p>);
    expect(style(title).fontSize).toBe("12px");
    expect(style(title).fontWeight).toBe("600");
    expect(style(label).color).toBe(style(title).color);
    const rule = draw(<div className={separator} />);
    expect(style(rule).height).toBe("1px");
  });
});

describe("the segmented group", () => {
  it("lights the chosen segment, by data-active or aria-checked, apart from the others", () => {
    const group = draw(
      <div className={cn(...segmentedGroup)}>
        <button type="button" className={cn(...segment)}>
          Preview
        </button>
        <button type="button" data-active="" className={cn(...segment)}>
          Code
        </button>
        <button type="button" role="radio" aria-checked="true" className={cn(...segment)}>
          Dark
        </button>
      </div>,
    );
    const [resting, active, checked] = [...group.querySelectorAll("button")].map(
      (button) => style(button).backgroundColor,
    );
    expect(active).not.toBe(resting);
    expect(checked).toBe(active);
    expect(style(group).boxShadow).not.toBe("none");
  });
});

describe("the status inks and tints", () => {
  it("give each status an ink and a ground of its own, and none a neutral ground", () => {
    const statuses = ["success", "failure", "waiting"] as const;
    const inks = statuses.map(
      (status) => style(draw(<p className={statusInk({ status })}>A</p>)).color,
    );
    const grounds = statuses.map(
      (status) => style(draw(<p className={statusTint({ status })}>A</p>)).backgroundColor,
    );
    expect(new Set(inks).size).toBe(3);
    expect(new Set(grounds).size).toBe(3);
    const neutral = draw(<p className={statusTint({ status: "neutral" })}>A</p>);
    expect(style(neutral).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style(neutral).boxShadow).not.toBe("none");
  });
});

describe("the tile", () => {
  it("is a lit square by default and a circle when round, sized from its scale", () => {
    const square = draw(<span className={tile()}>M</span>);
    const round = draw(<span className={tile({ shape: "round", size: "sm" })}>M</span>);
    expect(style(square).width).toBe("36px");
    expect(style(square).backgroundImage).not.toBe("none");
    expect(style(round).width).toBe("28px");
    expect(Number.parseFloat(style(round).borderTopLeftRadius)).toBeGreaterThanOrEqual(14);
  });
});

describe("the track", () => {
  it("is a thin sunken track holding a full-height bar of the first chart color", () => {
    const slots = track();
    const rail = draw(
      <div className={slots.track()}>
        <div className={slots.bar()} style={{ width: "50%" }} />
      </div>,
    );
    const bar = rail.firstElementChild!;
    expect(style(rail).height).toBe("4px");
    expect(style(rail).overflow).toBe("hidden");
    expect(style(bar).height).toBe("4px");
    expect(sameColor(style(bar).backgroundColor, tokenAt(rail, "--ui-chart-1"))).toBe(true);
  });
});
