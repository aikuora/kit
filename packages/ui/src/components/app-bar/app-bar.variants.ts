import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * The bar across the top of an app: the ground seen through it, blurred, and a rule under it. Wide,
 * it is one line, who it is, the sections, the tools; narrow, the sections drop to a second line
 * that scrolls sideways, so every section stays one tap away and the page keeps its width. Wide and
 * narrow are the bar's own width, not the screen's, so a bar inside a narrower frame still fits.
 */
export const root = tv({
  slots: {
    bar: [
      "ak:@container ak:sticky ak:top-0 ak:z-30 ak:font-ui ak:bg-bg/85 ak:backdrop-blur-[18px]",
      "ak:shadow-[inset_0_-1px_0_var(--ui-rule)]",
    ],
    inner: [
      "ak:mx-auto ak:box-border ak:grid ak:max-w-[1360px] ak:items-center ak:gap-x-ui-4",
      "ak:px-ui-4 ak:md:px-ui-6 ak:grid-cols-[1fr_auto] ak:[grid-template-areas:'brand_tools''nav_nav']",
      "ak:@min-[1180px]:grid-cols-[auto_1fr_auto] ak:@min-[1180px]:[grid-template-areas:'brand_nav_tools']",
    ],
  },
});

export const brand = tv({
  base: "ak:flex ak:h-14 ak:min-w-0 ak:items-center ak:gap-ui-3 ak:[grid-area:brand]",
});

/** A slanted rule between a mark and the names beside it. */
export const divider = tv({
  base: "ak:block ak:h-5 ak:w-px ak:shrink-0 ak:rotate-[18deg] ak:bg-rule-strong",
});

/** Who owns what the app governs: muted, and left out on a phone, where room is short. */
export const owner = tv({
  slots: {
    root: "ak:flex ak:min-w-0 ak:items-baseline ak:gap-ui-2 ak:text-nav ak:text-muted ak:max-sm:hidden",
    name: "ak:truncate",
    slash: "ak:text-muted",
  },
});

export const name = tv({
  base: "ak:min-w-0 ak:truncate ak:text-nav ak:font-(weight:--ui-weight-medium) ak:text-ink",
});

export const nav = tv({
  base: [
    "ak:-mx-ui-4 ak:flex ak:h-11 ak:items-stretch ak:gap-ui-1 ak:overflow-x-auto ak:px-ui-3",
    "ak:[grid-area:nav] ak:[scrollbar-width:none] ak:[&::-webkit-scrollbar]:hidden",
    "ak:md:-mx-ui-6 ak:md:px-ui-5",
    "ak:@min-[1180px]:mx-0 ak:@min-[1180px]:h-14 ak:@min-[1180px]:justify-center ak:@min-[1180px]:px-0",
  ],
});

/**
 * A section: muted until it is the page the person is on, which an underline in the ink marks. Its
 * focus ring is drawn inside its edge, so the scrolling row never clips it.
 */
export const item = tv({
  base: [
    "ak:relative ak:flex ak:shrink-0 ak:items-center ak:gap-ui-2 ak:rounded-[2px] ak:px-ui-3",
    "ak:text-nav ak:font-(weight:--ui-weight-medium) ak:whitespace-nowrap ak:text-muted",
    "ak:no-underline ak:cursor-pointer ak:transition-colors ak:duration-(--ui-duration-fast)",
    "ak:ease-ui ak:motion-reduce:transition-none ak:hover:text-ink",
    "ak:after:absolute ak:after:inset-x-ui-3 ak:after:bottom-0 ak:after:h-[2px]",
    "ak:after:rounded-full ak:after:bg-transparent",
    "ak:aria-[current=page]:text-ink ak:aria-[current=page]:after:bg-ink",
    focusRing,
    "ak:focus-visible:outline-offset-[calc(-1*var(--ui-focus-width))]",
  ],
});

export const tools = tv({
  base: "ak:flex ak:h-14 ak:items-center ak:justify-end ak:gap-ui-1 ak:[grid-area:tools]",
});
