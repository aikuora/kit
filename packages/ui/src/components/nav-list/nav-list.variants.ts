import { focusRing } from "../../primitives/focus/index.ts";
import { caption } from "../../primitives/label/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({ base: "ak:font-ui" });
export const group = tv({ base: "ak:mb-ui-6 ak:last:mb-0" });

/** A group's title: a caption, in line with its links' words. */
export const title = tv({ base: [caption, "ak:px-ui-3"] });
export const list = tv({ base: "ak:m-0 ak:grid ak:list-none ak:gap-px ak:p-0" });

/**
 * A link: muted until the pointer lights it; the page the visitor is on raised on a surface. A phone
 * gives each link more room, for a finger. Its focus ring is drawn inside its edge, so the list's
 * scroller never clips it and it never covers the next link.
 */
export const link = tv({
  base: [
    "ak:block ak:rounded-ui-sm ak:px-ui-3 ak:py-[6px] ak:text-nav ak:text-muted ak:no-underline",
    "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
    "ak:hover:bg-hover ak:hover:text-ink",
    "ak:aria-[current=page]:bg-surface-2 ak:aria-[current=page]:font-(weight:--ui-weight-medium)",
    "ak:aria-[current=page]:text-ink ak:aria-[current=page]:shadow-ui-1",
    "ak:max-md:py-ui-2 ak:max-md:text-body",
    focusRing,
    "ak:focus-visible:outline-offset-[calc(-1*var(--ui-focus-width))]",
  ],
});
