import { tv } from "../../utils/cn.ts";

/** Across, the steps share a row as cards once there is room; down, they hang from one rail. */
export const root = tv({
  base: "ak:m-0 ak:grid ak:list-none ak:p-0 ak:font-ui ak:[counter-reset:step]",
  variants: {
    direction: {
      across: "ak:grid-cols-1 ak:gap-ui-2 ak:md:auto-cols-fr ak:md:grid-flow-col",
      down: "ak:grid-cols-1 ak:gap-0",
    },
  },
  defaultVariants: { direction: "across" },
});

/**
 * A step. Across, each is a card: the current one raised and lit, the others only an edge. Down,
 * each hangs from the rail, which stops at the last.
 */
export const item = tv({
  base: "ak:group/step ak:relative ak:flex ak:gap-ui-3 ak:[counter-increment:step]",
  variants: {
    direction: {
      across: "ak:rounded-ui-md ak:p-ui-4 ak:shadow-[inset_0_0_0_1px_var(--ui-rule)]",
      down: "ak:pb-ui-4 ak:last:pb-0",
    },
    current: { true: "", false: "" },
  },
  compoundVariants: [
    {
      direction: "across",
      current: true,
      class: "ak:bg-surface-2 ak:bg-(image:--ui-light) ak:shadow-ui-2",
    },
  ],
  defaultVariants: { direction: "across", current: false },
});

export const rail =
  "ak:absolute ak:top-6 ak:bottom-0 ak:left-[9.5px] ak:w-px ak:bg-rule ak:group-last/step:hidden";

/** The step's mark: a tick once done, its number lit in the accent while current, a ring to come. */
export const marker = tv({
  base: [
    "ak:grid ak:size-5 ak:shrink-0 ak:place-items-center ak:rounded-full ak:text-[11px]",
    "ak:leading-none ak:tabular-nums ak:before:content-[counter(step)]",
  ],
  variants: {
    state: {
      done: "",
      current: "ak:bg-accent ak:font-semibold ak:text-on-accent",
      todo: "ak:text-muted ak:shadow-[inset_0_0_0_1.5px_var(--ui-rule-strong)]",
    },
  },
});

export const body = tv({ base: "ak:flex ak:min-w-0 ak:flex-1 ak:flex-col ak:gap-1" });

/** The step's name: in the ink, quieter for one to come, and across, for one done. */
export const title = tv({
  base: [
    "ak:text-nav ak:leading-[1.4] ak:font-(weight:--ui-weight-medium) ak:text-ink",
    "ak:group-data-quiet/step:text-muted",
  ],
});
export const detail = tv({ base: "ak:text-meta ak:leading-[1.5] ak:text-muted" });
export const action = tv({ base: "ak:mt-ui-2 ak:flex ak:flex-wrap ak:gap-ui-2" });
