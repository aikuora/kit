import { focusRing } from "../../primitives/focus/index.ts";
import { caption } from "../../primitives/label/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({ base: "ak:font-ui" });
export const title = tv({ base: caption });
export const list = tv({
  base: "ak:m-0 ak:grid ak:list-none ak:gap-px ak:border-l ak:border-rule ak:p-0",
});

/** A section's link: muted, the section in view in the ink with a mark on the rule beside it. */
export const link = tv({
  base: [
    "ak:-ml-px ak:block ak:border-l ak:border-transparent ak:py-[5px] ak:pr-ui-2 ak:text-meta",
    "ak:leading-[1.4] ak:text-muted ak:no-underline ak:transition-colors ak:duration-(--ui-duration-fast)",
    "ak:ease-ui ak:motion-reduce:transition-none ak:hover:text-ink",
    "ak:aria-[current=location]:border-ink ak:aria-[current=location]:text-ink",
    focusRing,
  ],
  variants: {
    level: {
      2: "ak:pl-ui-3",
      3: "ak:pl-ui-5",
    },
  },
  defaultVariants: { level: 2 },
});
