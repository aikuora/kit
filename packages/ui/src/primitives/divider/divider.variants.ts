import { tv } from "../../utils/cn.ts";
import { rule } from "../separator/index.ts";

/** A rule across what it parts, or words with a rule at each side that shares what is left. */
export const divider = tv({
  slots: {
    line: `${rule} ak:m-0 ak:w-full ak:shrink-0 ak:border-0`,
    root: [
      "ak:flex ak:w-full ak:items-center ak:gap-ui-4 ak:font-ui ak:text-meta ak:leading-[1.5]",
      "ak:text-muted",
    ],
    side: `${rule} ak:min-w-ui-4 ak:flex-1`,
  },
});
