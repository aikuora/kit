import { groupLabel as groupLabelLook } from "../../primitives/label/index.ts";
import { optionRow } from "../../primitives/option/index.ts";
import { tv } from "../../utils/cn.ts";

export const popup = tv({ base: "ak:max-h-[min(34rem,calc(100dvh-8rem))] ak:gap-0 ak:p-0" });

/**
 * The search field: the palette's own top row, on the popup's surface with no edge or ring of its
 * own, the magnifier before the input and the line under it.
 */
export const field = tv({
  base: [
    "ak:flex ak:h-12 ak:items-center ak:gap-ui-3 ak:border-b ak:border-rule ak:px-ui-4",
    "ak:text-muted ak:focus-within:text-ink",
  ],
});
export const input = tv({
  base: [
    "ak:h-full ak:w-full ak:min-w-0 ak:border-0 ak:bg-transparent ak:p-0 ak:font-ui ak:text-body",
    "ak:text-ink ak:outline-none ak:placeholder:text-muted",
  ],
});

/**
 * The button that opens the palette, on the field surface every field shares: the magnifier, the
 * placeholder in the muted ink, and the shortcut at its end. Collapsed, below 768px, it is the
 * magnifier alone.
 */
export const searchTrigger = tv({
  slots: {
    root: "ak:inline-flex ak:cursor-pointer ak:items-center ak:gap-ui-2 ak:px-[10px] ak:text-muted ak:md:w-64",
    glyph: "",
    placeholder: "ak:min-w-0 ak:truncate",
    hint: "ak:ml-auto",
  },
  variants: {
    collapse: {
      true: {
        root: "ak:max-md:aspect-square ak:max-md:justify-center ak:max-md:px-0",
        placeholder: "ak:max-md:sr-only",
        hint: "ak:max-md:hidden",
      },
      false: {},
    },
    /** The height, from the control scale, as a button's. */
    size: { sm: {}, md: {}, lg: {} },
  },
  defaultVariants: { collapse: true, size: "md" },
});

export const list = tv({
  base: "ak:min-h-0 ak:flex-1 ak:overflow-y-auto ak:overscroll-contain ak:p-ui-2 ak:empty:hidden",
});
export const group = tv({ base: "ak:not-last:mb-ui-2" });
export const groupLabel = tv({ base: groupLabelLook });

/** A result: a roomy option row, since a result is read before it is chosen. */
export const item = tv({ extend: optionRow, defaultVariants: { density: "roomy" } });
/** What a result says at its end, such as the page a section is on, quieter than the result. */
export const itemDetail = tv({ base: "ak:ml-auto ak:shrink-0 ak:text-meta ak:text-muted" });
export const itemLabel = tv({ base: "ak:min-w-0 ak:truncate" });
export const empty = tv({
  base: "ak:px-ui-5 ak:py-ui-6 ak:text-nav ak:text-muted ak:empty:hidden",
});

export const footer = tv({
  base: [
    "ak:flex ak:flex-wrap ak:items-center ak:gap-x-ui-4 ak:gap-y-ui-1 ak:border-t ak:border-rule",
    "ak:px-ui-4 ak:py-ui-2 ak:text-meta ak:text-muted",
  ],
});
