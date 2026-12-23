import { tv } from "../../utils/cn.ts";

/** Someone else's words, set off by a rule at their start, in italics, with who wrote them. */
export const quote = tv({
  slots: {
    root: [
      "ak:m-0 ak:flex ak:flex-col ak:gap-ui-2 ak:border-0 ak:border-l-2 ak:border-solid",
      "ak:border-rule-strong ak:pl-ui-4 ak:font-ui",
    ],
    text: [
      "ak:m-0 ak:text-body ak:leading-[1.5] ak:text-ink ak:italic",
      "ak:before:content-['“'] ak:after:content-['”']",
    ],
    source: "ak:text-meta ak:text-muted",
  },
});
