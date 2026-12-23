import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/** Long-form text: the first paragraph under the title is its lead, larger and calmer. */
export const root = tv({
  base: "ak:font-ui ak:[&>h1+p]:mb-ui-6 ak:[&>h1+p]:text-lead ak:[&>h1+p]:leading-[1.6]",
});

/**
 * Headings from the theme's type scale, a modular one of 1.25 when the theme sets none: light and
 * tight at the top, calmer further down.
 */
export const heading = tv({
  base: "ak:text-ink ak:tracking-(--ui-tracking-heading)",
  variants: {
    level: {
      1: [
        "ak:mt-0 ak:mb-ui-4 ak:text-[length:var(--ui-step-3,1.953rem)] ak:font-normal ak:leading-[1.1]",
        "ak:md:text-[length:var(--ui-step-4,2.441rem)]",
      ],
      2: [
        "ak:mt-ui-8 ak:mb-ui-3 ak:scroll-mt-24 ak:text-[length:var(--ui-step-2,1.5625rem)] ak:font-normal",
        "ak:leading-[1.2]",
      ],
      3: [
        "ak:mt-ui-6 ak:mb-ui-2 ak:scroll-mt-24 ak:text-title ak:font-medium",
        "ak:tracking-(--ui-tracking-title)",
      ],
    },
  },
  defaultVariants: { level: 2 },
});

const BODY = "ak:my-ui-4 ak:text-body ak:leading-[1.7] ak:text-muted";

export const paragraph = tv({ base: BODY });

export const list = tv({
  base: [BODY, "ak:pl-ui-5 ak:marker:text-subtle"],
  variants: { ordered: { true: "ak:list-decimal", false: "ak:list-disc" } },
  defaultVariants: { ordered: false },
});

export const item = tv({ base: "ak:my-ui-1 ak:pl-ui-1" });

export const strong = tv({ base: "ak:font-medium ak:text-ink" });

/** A link: the ink, underlined in the strong rule, the underline in the accent under the pointer. */
export const link = tv({
  base: [
    "ak:rounded-[2px] ak:text-ink ak:underline ak:decoration-rule-strong ak:underline-offset-[3px]",
    "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
    "ak:hover:decoration-accent-mark",
    focusRing,
  ],
});

/** Code within a sentence: the code face on a press of the ink, a little smaller than the text. */
export const code = tv({
  base: [
    "ak:rounded-[5px] ak:bg-press ak:px-[0.35em] ak:py-[0.15em] ak:font-code ak:text-[0.85em]",
    "ak:text-ink ak:[font-variant-ligatures:none]",
  ],
});
