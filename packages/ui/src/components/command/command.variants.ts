import { enteredText } from "../../primitives/field/index.ts";
import { groupLabel as groupLabelLook } from "../../primitives/label/index.ts";
import { optionRow } from "../../primitives/option/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * The frame: a dialog's surface with a room of its own around the ground the results lie on. Its
 * corners follow one another, each the one inside it plus the room, from the row's, a touch tighter
 * than the theme's small radius, out to the frame's.
 */
export const popup = tv({
  base: [
    "ak:[--ak-room:6px] ak:[--ak-row:max(0px,calc(var(--ui-radius-sm)_-_2px))]",
    "ak:[--ak-ground:calc(var(--ak-row)_+_var(--ak-room))]",
    "ak:max-h-[min(30rem,calc(100dvh-8rem))] ak:max-w-[600px] ak:gap-0 ak:p-(--ak-room)",
    "ak:rounded-[calc(var(--ak-ground)_+_var(--ak-room))]",
  ],
});

/** What the frame holds in its middle: the page's own ground, sunk under the frame. */
const GROUND = [
  "ak:rounded-(--ak-ground) ak:bg-bg ak:shadow-ui-well",
  "ak:forced-colors:border ak:forced-colors:border-solid",
];

/** The room before the words of the field, of a row and of the footer, so they start on one line. */
const INSET = "ak:px-[calc(var(--ak-room)_+_var(--ui-space-3))]";

/**
 * The search field: the palette's own top row, on the frame with no edge or ring of its own, the
 * magnifier before the input. It keeps its height however many results there are.
 */
export const field = tv({
  base: [
    "ak:flex ak:shrink-0 ak:items-center ak:gap-ui-3 ak:text-muted ak:focus-within:text-ink",
    INSET,
  ],
});
export const input = tv({
  base: [
    "ak:h-full ak:w-full ak:min-w-0 ak:border-0 ak:bg-transparent ak:p-0 ak:font-ui ak:text-body",
    "ak:text-ink ak:outline-none ak:placeholder:text-muted",
    enteredText,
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
    hint: "ak:top-0 ak:ml-auto",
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
  base: [
    "ak:min-h-0 ak:flex-1 ak:overflow-y-auto ak:overscroll-contain ak:p-(--ak-room) ak:empty:hidden",
    ...GROUND,
  ],
});
export const group = tv({ base: "ak:not-last:mb-ui-2" });
export const groupLabel = tv({ base: groupLabelLook });

/** A result: a roomy option row, since a result is read before it is chosen. */
export const item = tv({
  extend: optionRow,
  base: "ak:group/result ak:rounded-(--ak-row)",
  variants: { density: { roomy: "ak:py-ui-1" } },
  defaultVariants: { density: "roomy" },
});
/** The key that takes a result, at the end of the highlighted one. */
export const itemKey = tv({
  base: "ak:ml-auto ak:hidden ak:text-muted ak:group-data-highlighted/result:block",
});
/** What a result says at its end, such as the page a section is on, quieter than the result. */
export const itemDetail = tv({
  base: "ak:ml-auto ak:shrink-0 ak:text-meta ak:text-muted ak:[&+svg]:ml-0",
});
export const itemLabel = tv({ base: "ak:min-w-0 ak:truncate" });
export const empty = tv({
  base: ["ak:py-ui-6 ak:text-nav ak:text-muted ak:empty:hidden", INSET, ...GROUND],
});

export const footer = tv({
  base: [
    "ak:flex ak:shrink-0 ak:flex-wrap ak:items-center ak:gap-x-ui-4 ak:gap-y-ui-1",
    "ak:pt-[calc(var(--ak-room)_*_2)] ak:pb-(--ak-room) ak:text-meta ak:text-muted",
    INSET,
  ],
});
