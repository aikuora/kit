import { focusRing } from "../../primitives/focus/index.ts";
import { surface } from "../../primitives/surface/index.ts";
import { tv } from "../../utils/cn.ts";

/** The frame around a block of code: a surface one step up, the code's well inside it. */
export const root = tv({ base: [surface({ padding: "none" }), "ak:block ak:p-1.5"] });

/** What the code is, such as its language, above it. */
export const label = tv({
  base: "ak:m-0 ak:px-ui-3 ak:pt-ui-1 ak:pb-ui-2 ak:text-meta ak:text-muted",
});

/**
 * The code: monochrome, ink for keywords and grey for the rest, on a well a step below the frame.
 * Each `--code-` property is the one a highlighter writes on its tokens, Shiki's CSS-variables
 * theme among them, so highlighted code follows the theme and the mode. A line longer than the block
 * scrolls inside it, with an edge in the strong rule on the side where more of the line waits;
 * `wrap` breaks it inside the block instead, anywhere, so a value read whole, such as a secret, never
 * hides a part of itself. The `code` inside takes the block's code face, whatever a page's base
 * styles give a `code`.
 */
export const pre = tv({
  base: [
    "ak:[--code-foreground:var(--ui-muted)] ak:[--code-background:var(--ui-surface-sunk)]",
    "ak:[--code-token-keyword:var(--ui-ink)] ak:[--code-token-constant:var(--ui-ink)]",
    "ak:[--code-token-string:var(--ui-line)] ak:[--code-token-string-expression:var(--ui-line)]",
    "ak:[--code-token-comment:var(--ui-muted)] ak:[--code-token-function:var(--ui-muted)]",
    "ak:[--code-token-parameter:var(--ui-muted)] ak:[--code-token-punctuation:var(--ui-muted)]",
    "ak:[--code-token-link:var(--ui-ink)] ak:[--code-token-inserted:var(--ui-ink)]",
    "ak:[--code-token-deleted:var(--ui-muted)] ak:[--code-token-changed:var(--ui-ink)]",
    "ak:m-0 ak:box-border ak:rounded-ui-md ak:px-[18px] ak:py-ui-4 ak:shadow-ui-well",
    "ak:font-code ak:text-meta ak:leading-[1.75] ak:text-muted ak:[font-variant-ligatures:none]",
    "ak:[tab-size:2] ak:overflow-x-auto ak:[scrollbar-width:thin]",
    "ak:[scrollbar-color:var(--ui-rule-strong)_transparent]",
    "ak:[background:linear-gradient(to_right,var(--ui-surface-sunk),transparent)_left/24px_100%_no-repeat_local,linear-gradient(to_left,var(--ui-surface-sunk),transparent)_right/24px_100%_no-repeat_local,linear-gradient(to_right,var(--ui-rule-strong),transparent)_left/10px_100%_no-repeat_scroll,linear-gradient(to_left,var(--ui-rule-strong),transparent)_right/10px_100%_no-repeat_scroll,var(--ui-surface-sunk)]",
    "ak:[&>code]:block ak:[&>code]:min-w-full ak:[&>code]:rounded-none",
    "ak:[&>code]:bg-transparent ak:[&>code]:p-0 ak:[&>code]:text-[1em] ak:[&>code]:text-inherit",
    "ak:[&>code]:font-[inherit]",
    focusRing,
  ],
  variants: {
    wrap: {
      false: "ak:[&>code]:w-max",
      true: "ak:whitespace-pre-wrap ak:wrap-anywhere ak:[&>code]:w-auto",
    },
  },
  defaultVariants: { wrap: false },
});
