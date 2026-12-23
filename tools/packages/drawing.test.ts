import { describe, expect, it } from "vite-plus/test";

import { judgeText, partsOf } from "./drawing.ts";

const messages = (text: string, prefix = "sk:") =>
  judgeText("packages/sites/src/a.tsx", text, prefix).map(
    ({ line, message }) => `${line}: ${message}`,
  );

describe("partsOf", () => {
  it("splits a class at its colons, keeping the ones inside brackets", () => {
    expect(partsOf("sk:md:[--ui-gutter:var(--ui-space-5)]")).toEqual({
      variants: ["md"],
      utility: "[--ui-gutter:var(--ui-space-5)]",
    });
    expect(partsOf("sk:max-md:data-open:bg-bg")).toEqual({
      variants: ["max-md", "data-open"],
      utility: "bg-bg",
    });
  });
});

describe("judgeText", () => {
  it("rejects a control's element drawn in a site", () => {
    expect(
      messages('const a = 1;\n<button type="button">Go</button>\n<svg viewBox="0 0 1 1" />'),
    ).toEqual(["2: draws a <button> itself", "3: draws a <svg> itself"]);
  });

  it("rejects a class that paints or answers a state, at any breakpoint", () => {
    expect(
      messages('const A = "sk:rounded-ui-sm sk:md:bg-surface-2";\nconst B = "sk:hover:underline";'),
    ).toEqual([
      "1: a class paints (sk:rounded-ui-sm)",
      "1: a class paints (sk:md:bg-surface-2)",
      "2: a class answers a control's state (sk:hover:underline)",
    ]);
  });

  it("passes layout: grids, gaps, sizes, sticking, hiding, and the page's own ground", () => {
    expect(
      messages(
        'const G = "sk:md:grid sk:gap-ui-3 sk:w-full sk:sticky sk:top-0 sk:max-md:sr-only sk:bg-bg sk:max-md:data-open:fixed sk:md:[--ui-gutter:var(--ui-space-5)]";',
      ),
    ).toEqual([]);
  });

  it("passes a link drawn as a plain anchor, which the site's router replaces", () => {
    expect(messages("return <a {...props} />;")).toEqual([]);
  });

  it("passes an svg that is an image named for a reader, such as a logo, never a glyph", () => {
    expect(
      messages('<svg\n  role="img"\n  aria-label="Aikuora"\n  fill="currentColor"\n/>'),
    ).toEqual([]);
    expect(messages('<svg aria-hidden="true" viewBox="0 0 16 16" />')).toEqual([
      "1: draws a <svg> itself",
    ]);
  });

  it("reads classes without a prefix in a site that writes none, plain words left alone", () => {
    expect(
      messages(
        'const A = "my-ui-5 rounded-ui-lg [&>h1+p]:text-lead hover:underline";\nconst B = "Draws an underline under a link.";\nconst C = "max-sm:hidden grid-cols-[12rem_1fr]";',
        "",
      ),
    ).toEqual([
      "1: a class paints (rounded-ui-lg)",
      "1: a class paints ([&>h1+p]:text-lead)",
      "1: a class answers a control's state (hover:underline)",
    ]);
  });
});
