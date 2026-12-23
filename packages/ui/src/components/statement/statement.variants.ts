import { statusInk, statusTint } from "../../primitives/status/index.ts";
import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A fact said in one plain sentence, after a round mark of its kind: the mark spans the title and
 * the description under it, which read as one column.
 */
export const statement = tv({
  slots: {
    root: "ak:grid ak:grid-cols-[auto_minmax(0,1fr)] ak:gap-x-ui-3 ak:gap-y-1 ak:font-ui",
    icon: [tile({ shape: "round", size: "sm" }), "ak:row-span-2 ak:mt-px ak:self-start"],
    title: "ak:col-start-2 ak:m-0 ak:text-body ak:leading-[1.45] ak:text-ink",
    description: "ak:col-start-2 ak:m-0 ak:text-nav ak:leading-[1.5] ak:text-muted ak:text-pretty",
  },
  variants: {
    tone: {
      /** A fact that changes nothing, or says who confirms: a quiet mark. */
      neutral: { icon: "ak:bg-surface-3 ak:bg-none ak:text-muted ak:shadow-none" },
      /** A fact that changes something outside, which a person should weigh: the waiting tint. */
      waiting: {
        icon: [
          statusTint({ status: "waiting" }),
          statusInk({ status: "waiting" }),
          "ak:bg-none ak:shadow-none",
        ],
      },
    },
  },
  defaultVariants: { tone: "neutral" },
});
