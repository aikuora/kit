import { tv } from "../../utils/cn.ts";

/**
 * A key to press: a cap in the interface's face, a layer of the ink over whatever it is on, edged with
 * a hairline of the ink and a second one at its foot. Made of the ink rather than of a surface, it is
 * told from the page, a card and an overlay alike, in either mode.
 */
export const kbd = tv({
  slots: {
    root: [
      "ak:box-border ak:inline-flex ak:shrink-0 ak:items-center ak:justify-center ak:rounded-[5px]",
      "ak:bg-hover ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong),inset_0_-2px_0_var(--ui-rule)]",
      "ak:forced-colors:border ak:forced-colors:border-solid",
      "ak:font-ui ak:leading-none ak:text-muted ak:relative ak:-top-[0.1em] ak:align-middle",
    ],
    symbol: "ak:leading-none",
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
    "ak:inline-flex ak:items-center ak:gap-0.5 ak:align-middle ak:relative ak:-top-[0.1em]",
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
