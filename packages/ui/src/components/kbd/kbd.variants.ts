import { tv } from "../../utils/cn.ts";

/**
 * A key to press: a flat cap in the interface's face, a soft layer of the ink over whatever it is on,
 * with no outline and no shadow, which are a field's and a control's. Made of the ink rather than of a
 * surface, it is told from the page, a card, a field and an overlay alike, in either mode. Where the
 * browser forces its own colors, which drop the layer, it takes a border.
 */
export const kbd = tv({
  slots: {
    root: [
      "ak:box-border ak:inline-flex ak:shrink-0 ak:items-center ak:justify-center ak:rounded-[6px]",
      "ak:bg-press ak:forced-colors:border ak:forced-colors:border-solid",
      "ak:font-ui ak:leading-none ak:text-muted ak:relative ak:-top-[0.1em] ak:align-middle",
    ],
    /**
     * With forced colors, the ground a browser paints behind a sign's text would cover the cap's
     * border, so the sign takes the cap's forced color and no ground.
     */
    symbol: "ak:leading-none ak:forced-colors:[forced-color-adjust:preserve-parent-color]",
  },
  variants: {
    /** `sm` beside a control's or a footer's small text, `md` in a paragraph. */
    size: {
      sm: { root: "ak:h-5 ak:min-w-5 ak:px-1 ak:text-[12px]", symbol: "ak:text-[14px]" },
      md: {
        root: "ak:mx-[3px] ak:h-6 ak:min-w-6 ak:px-1.5 ak:text-[13px]",
        symbol: "ak:text-[16px]",
      },
    },
    /** A word of short letters alone, such as `esc`, whose ink sits under the middle of the line. */
    short: { true: { root: "ak:pb-[0.1em]" } },
  },
  defaultVariants: { size: "md" },
});

/** Keys pressed together, side by side, with a paragraph's distance from the words only at its ends. */
export const group = tv({
  base: [
    "ak:inline-flex ak:items-center ak:gap-1 ak:align-middle ak:relative ak:-top-[0.1em]",
    "ak:[&>kbd]:top-0 ak:[&>kbd:not(:first-child)]:ml-0 ak:[&>kbd:not(:last-child)]:mr-0",
  ],
});

/** Keys and what they do, on one line: the words a little further from the keys than these are apart. */
export const hint = tv({
  base: [
    "ak:inline-flex ak:items-center ak:gap-1.5 ak:whitespace-nowrap",
    "ak:[&>kbd]:top-0 ak:[&_kbd]:mx-0 ak:[&>kbd+kbd]:-ml-0.5",
  ],
});
