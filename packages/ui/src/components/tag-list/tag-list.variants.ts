import { tv } from "../../utils/cn.ts";

/** A list of small raised tags, each a name and a hint under it, wrapping as the room allows. */
export const tagList = tv({
  slots: {
    root: "ak:m-0 ak:flex ak:list-none ak:flex-wrap ak:gap-ui-2 ak:p-0 ak:font-ui",
    item: [
      "ak:box-border ak:flex ak:flex-col ak:gap-[2px] ak:rounded-ui-sm ak:bg-surface-2",
      "ak:px-ui-3 ak:py-ui-2 ak:shadow-ui-control",
    ],
    name: "ak:text-nav ak:font-(weight:--ui-weight-medium) ak:text-ink",
    hint: "ak:text-[12px] ak:leading-tight ak:text-muted",
  },
});
