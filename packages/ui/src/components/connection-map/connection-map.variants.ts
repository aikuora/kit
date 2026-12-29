import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A line's ink by its state: a status's ink for one waiting or blocked, otherwise the dim line, the
 * faintest that still reads at 3:1 on the ground. A live line is told apart by its traffic.
 */
export const line = tv({
  variants: {
    state: {
      live: "ak:stroke-line-dim",
      waiting: "ak:stroke-status-wait-ink",
      blocked: "ak:stroke-status-bad-ink",
      pending: "ak:stroke-line-dim",
      off: "ak:stroke-line-dim",
    },
  },
});

/**
 * The map's frame: a container, so the map reads across or as a tree by its own width, not the
 * screen's. Across, five columns: the source, its lead, the hub, the branches, the targets.
 */
export const map = tv({
  slots: {
    root: "ak:m-0 ak:min-w-0 ak:font-ui ak:@container",
    stage: "ak:relative",
    lines: "ak:pointer-events-none ak:absolute ak:inset-0 ak:z-0 ak:overflow-visible",
    nodes: [
      "ak:relative ak:m-0 ak:grid ak:list-none ak:grid-cols-1 ak:items-center ak:gap-y-ui-5 ak:p-0",
      "ak:@[720px]:grid-cols-[minmax(150px,200px)_minmax(48px,1fr)_minmax(170px,220px)_minmax(96px,1.4fr)_minmax(260px,340px)]",
      "ak:@[720px]:gap-y-ui-3",
    ],
    source:
      "ak:justify-self-start ak:@[720px]:col-start-1 ak:@[720px]:row-span-full ak:@[720px]:justify-self-stretch",
    hub: "ak:justify-self-start ak:@[720px]:col-start-3 ak:@[720px]:row-span-full ak:@[720px]:justify-self-stretch",
    target:
      "ak:ml-[44px] ak:min-w-0 ak:@[720px]:col-start-5 ak:@[720px]:row-(--map-row) ak:@[720px]:ml-0",
    words: "ak:flex ak:min-w-0 ak:flex-1 ak:flex-col ak:gap-[3px]",
    name: "ak:truncate ak:text-nav ak:leading-tight ak:font-(weight:--ui-weight-medium) ak:text-ink",
    caption: "ak:text-meta ak:leading-snug ak:text-muted",
    state: "ak:shrink-0",
    legend:
      "ak:mt-ui-5 ak:flex ak:flex-wrap ak:gap-x-ui-5 ak:gap-y-ui-2 ak:text-meta ak:text-muted",
    key: "ak:inline-flex ak:items-center ak:gap-ui-2",
  },
});

/**
 * A node of the map: a lit raised card. The hub is larger and higher; a target still pending is
 * only an edge, not yet there; the one a page is about is ringed in the accent; a target that leads
 * somewhere is a link, lit under the pointer and ringed when focused.
 */
export const node = tv({
  base: [
    "ak:relative ak:z-[1] ak:box-border ak:flex ak:items-center ak:gap-ui-3 ak:rounded-ui-md",
    "ak:bg-surface-2 ak:bg-(image:--ui-light) ak:px-ui-3 ak:py-ui-3 ak:shadow-ui-1 ak:no-underline",
  ],
  variants: {
    kind: {
      source: "ak:pr-ui-5 ak:@[720px]:pr-ui-3",
      hub: [
        "ak:rounded-ui-lg ak:py-ui-3 ak:shadow-ui-2",
        "ak:@[720px]:flex-col ak:@[720px]:items-start ak:@[720px]:gap-ui-2 ak:@[720px]:p-ui-4",
      ],
      target:
        "ak:min-w-0 ak:transition-[background-color,box-shadow] ak:duration-(--ui-duration-fast)",
    },
    pending: {
      true: "ak:bg-transparent ak:bg-none ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong)]",
    },
    focus: { true: "ak:shadow-[0_0_0_1.5px_var(--ui-accent-mark),var(--ui-shadow-2)]" },
    link: { true: ["ak:cursor-pointer ak:hover:bg-surface-3", focusRing] },
  },
});

/** A figure on a line, such as "137 today", in a small chip, in its state's ink. */
export const chip = tv({
  base: [
    "ak:pointer-events-none ak:absolute ak:z-[2] ak:inline-flex ak:-translate-x-1/2",
    "ak:-translate-y-1/2 ak:items-center ak:gap-1 ak:rounded-ui-pill ak:bg-surface-1 ak:px-2",
    "ak:py-[3px] ak:text-[11px] ak:leading-none ak:whitespace-nowrap",
    "ak:shadow-[0_0_0_1px_var(--ui-rule)]",
  ],
  variants: {
    state: {
      live: "ak:font-code ak:text-muted",
      waiting: "ak:text-status-wait-ink",
      blocked: "ak:text-status-bad-ink",
      pending: "ak:text-muted",
      off: "ak:text-muted",
    },
  },
});
