import { createTV } from "tailwind-variants";
import { extendTailwindMerge } from "tailwind-merge";

import { tokenNames } from "../theme/tokens.ts";

/** The font sizes the theme names; `--ui-text-disabled` is a color, so the sizes are listed. */
const TEXT_SIZES = ["meta", "nav", "body", "title", "lead"];

/** What follows `--ui-<group>-` in the token names: `radius-md` gives `md`. */
function stepsOf(group: string): string[] {
  const prefix = `--ui-${group}-`;
  return tokenNames
    .filter((name) => name.startsWith(prefix))
    .map((name) => name.slice(prefix.length));
}

const named = (group: string): string[] => stepsOf(group).map((step) => `ui-${step}`);

/**
 * Merges Tailwind classes that carry the package's `ak` prefix. The merger has to know the theme's
 * own names, or it would take `text-body` for a color and drop it next to `text-ink`.
 */
export const merge = extendTailwindMerge({
  prefix: "ak",
  extend: {
    theme: {
      text: TEXT_SIZES,
      radius: named("radius"),
      spacing: named("space"),
      shadow: named("shadow"),
    },
  },
});

/** Joins class names, the later one winning over an earlier one that sets the same property. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return merge(classes.filter(Boolean).join(" "));
}

/** `tv` that merges with the package's prefix. */
export const tv = createTV({ twMerge: merge });
