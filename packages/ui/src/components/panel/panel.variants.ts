import { focusRing } from "../../primitives/focus/index.ts";
import { surface } from "../../primitives/surface/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A region of a page with a small head: lit on the base surface, sunk into the ground for what is
 * quieter, or plain, with no surface, inside another.
 */
export const root = tv({
  base: "ak:flex ak:min-w-0 ak:flex-col",
  variants: {
    tone: {
      base: surface({ tone: "base", padding: "none" }),
      sunk: surface({ tone: "sunk", padding: "none" }),
      plain: "ak:relative ak:box-border ak:font-ui",
    },
  },
  defaultVariants: { tone: "base" },
});

export const header = tv({
  base: [
    "ak:flex ak:min-h-12 ak:items-center ak:gap-ui-3 ak:px-ui-4 ak:pt-ui-4 ak:pb-ui-2",
    "ak:sm:px-ui-5",
  ],
});

export const title = tv({
  base: "ak:m-0 ak:text-nav ak:font-(weight:--ui-weight-medium) ak:text-ink",
});

/** A figure or a state beside the title, which a phone leaves out, where room is short. */
export const meta = tv({ base: "ak:text-meta ak:text-muted ak:max-sm:hidden" });

/** Where the panel's whole story is, at the head's end. */
export const link = tv({
  slots: {
    root: [
      "ak:ml-auto ak:inline-flex ak:items-center ak:gap-ui-1 ak:rounded-[4px] ak:text-meta",
      "ak:text-muted ak:no-underline ak:hover:text-ink",
      focusRing,
    ],
    glyph: "ak:size-3",
  },
});

/** What the panel holds; with no head above it, the room a head would leave. */
export const body = tv({
  base: "ak:min-w-0 ak:px-ui-4 ak:pb-ui-5 ak:first:pt-ui-5 ak:sm:px-ui-5",
});
