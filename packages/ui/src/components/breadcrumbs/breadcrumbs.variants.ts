import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({
  slots: {
    nav: "ak:font-ui ak:text-meta ak:text-muted",
    list: "ak:m-0 ak:flex ak:list-none ak:flex-wrap ak:items-center ak:gap-ui-1 ak:p-0",
  },
});

/** A place: a chevron before it unless it is the first, then its link, or its name in the ink. */
export const item = tv({
  slots: {
    root: "ak:group/crumb ak:inline-flex ak:items-center ak:gap-ui-1",
    chevron: "ak:size-3 ak:text-subtle ak:group-first/crumb:hidden",
    link: ["ak:rounded-[4px] ak:text-muted ak:no-underline ak:hover:text-ink", focusRing],
    current: "ak:text-ink",
  },
});
