import { tv } from "../../utils/cn.ts";

/**
 * A key to press: the code face on a small raised step, as tall as the text around it allows. A
 * symbol, such as ⌘ or ↵, is drawn in the interface's face at the text's own size, since the code
 * face draws it too small to read.
 */
export const kbd = tv({
  slots: {
    root: [
      "ak:box-border ak:inline-flex ak:items-center ak:justify-center ak:rounded-[5px]",
      "ak:bg-surface-2 ak:font-code ak:leading-none ak:text-muted ak:shadow-ui-control",
      "ak:align-middle ak:[font-variant-ligatures:none]",
    ],
    symbol: "ak:font-ui ak:leading-none",
  },
  variants: {
    /** `sm` beside a control's or a footer's small text, `md` in a paragraph. */
    size: {
      sm: { root: "ak:h-5 ak:min-w-5 ak:px-1 ak:text-[12px]", symbol: "ak:text-[14px]" },
      md: { root: "ak:h-6 ak:min-w-6 ak:px-1.5 ak:text-[13px]", symbol: "ak:text-[16px]" },
    },
  },
  defaultVariants: { size: "md" },
});

/** Keys pressed together, side by side. */
export const group = tv({ base: "ak:inline-flex ak:items-center ak:gap-0.5 ak:align-middle" });
