import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * Who can read something, party by party, each on a row with its answer at the end: a list a person
 * can check, rather than a promise in a paragraph. The one who can read it has a lock, held; those
 * who never can, an eye struck through, on an empty ring.
 */
export const accessList = tv({
  slots: {
    root: [
      "ak:m-0 ak:flex ak:list-none ak:flex-col ak:divide-y ak:divide-rule ak:overflow-hidden",
      "ak:rounded-ui-md ak:bg-surface-1 ak:p-0 ak:font-ui ak:shadow-ui-1",
    ],
    item: [
      "ak:grid ak:grid-cols-[auto_minmax(0,1fr)_auto] ak:items-center ak:gap-x-ui-3",
      "ak:gap-y-[2px] ak:px-ui-4 ak:py-ui-3",
    ],
    mark: [tile({ shape: "round", size: "sm" }), "ak:row-span-2 ak:bg-none ak:shadow-none"],
    who: "ak:col-start-2 ak:text-nav ak:text-ink",
    detail: "ak:col-start-2 ak:text-[12px] ak:leading-snug ak:text-muted",
    answer: [
      "ak:col-start-3 ak:row-span-2 ak:row-start-1 ak:text-right ak:text-meta",
      "ak:font-(weight:--ui-weight-medium)",
    ],
  },
  variants: {
    sees: {
      true: { mark: "ak:bg-surface-3 ak:text-ink", answer: "ak:text-muted" },
      false: {
        mark: "ak:bg-transparent ak:text-muted ak:shadow-[inset_0_0_0_1px_var(--ui-rule)]",
        answer: "ak:text-ink",
      },
    },
  },
  defaultVariants: { sees: false },
});
