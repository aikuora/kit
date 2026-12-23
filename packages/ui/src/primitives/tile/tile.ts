import { tv } from "../../utils/cn.ts";
import { statusInk, statusTint } from "../status/index.ts";

/**
 * A small holder of a glyph, a letter or initials, which stands for something or someone: a system,
 * an app, a person, the kind of a fact. `raised` is a lit step of the surface, as a control is;
 * `outline` only an edge, for what is quieter or not there yet; `accent` the accent's fill; and a
 * status its tint and its ink. `square` for a thing, `round` for a person or a fact's mark. The
 * glyph inside takes the size the holder gives it.
 */
export const tile = tv({
  base: [
    "ak:relative ak:box-border ak:inline-grid ak:shrink-0 ak:place-items-center ak:font-ui",
    "ak:leading-none ak:select-none ak:font-(weight:--ui-weight-medium)",
  ],
  variants: {
    shape: { square: "", round: "ak:rounded-full" },
    size: {
      xs: "ak:size-5 ak:text-[9px] ak:[&>svg]:size-3",
      sm: "ak:size-7 ak:text-[11px] ak:[&>svg]:size-3.5",
      md: "ak:size-9 ak:text-[13px] ak:[&>svg]:size-4",
      lg: "ak:size-12 ak:text-[17px] ak:[&>svg]:size-5",
      xl: "ak:size-16 ak:text-[22px] ak:[&>svg]:size-7",
    },
    look: {
      raised: "ak:bg-surface-3 ak:bg-(image:--ui-light) ak:text-ink ak:shadow-ui-control",
      outline: "ak:text-muted ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong)]",
      accent: "ak:bg-accent ak:text-on-accent ak:shadow-ui-accent",
      success: [statusTint({ status: "success" }), statusInk({ status: "success" })],
      failure: [statusTint({ status: "failure" }), statusInk({ status: "failure" })],
      waiting: [statusTint({ status: "waiting" }), statusInk({ status: "waiting" })],
    },
  },
  compoundVariants: [
    { shape: "square", size: "xs", class: "ak:rounded-[6px]" },
    { shape: "square", size: "sm", class: "ak:rounded-[8px]" },
    { shape: "square", size: "md", class: "ak:rounded-ui-sm" },
    { shape: "square", size: "lg", class: "ak:rounded-ui-md" },
    { shape: "square", size: "xl", class: "ak:rounded-ui-lg" },
  ],
  defaultVariants: { shape: "square", size: "md", look: "raised" },
});
