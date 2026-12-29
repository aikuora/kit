import { lifted } from "../../primitives/lift/index.ts";
import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A key as an object with a state. Held, sealed or being revoked, it is a raised card lit from above,
 * a lock on its mark; missing or revoked, it is an empty slot: an edge of the strong rule over a
 * faint hatch, a key on its mark.
 */
const held = { root: ["ak:bg-surface-2 ak:bg-(image:--ui-light) ak:shadow-ui-2", lifted] };

/** The hatch is faint lines of the hover wash, so it reads as empty on any ground, in any mode. */
const empty = {
  root: [
    "ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong)]",
    "ak:bg-[repeating-linear-gradient(135deg,transparent_0_9px,var(--ui-hover)_9px_10px)]",
  ],
  icon: "ak:bg-surface-1 ak:bg-none ak:text-muted ak:shadow-[inset_0_0_0_1px_var(--ui-rule-strong)]",
};

export const keyCard = tv({
  slots: {
    root: [
      "ak:relative ak:box-border ak:flex ak:flex-col ak:gap-ui-4 ak:overflow-hidden",
      "ak:rounded-ui-lg ak:p-ui-5 ak:font-ui",
    ],
    header:
      "ak:grid ak:grid-cols-[auto_minmax(0,1fr)_auto] ak:items-start ak:gap-x-ui-3 ak:gap-y-1",
    icon: [tile({ size: "md" }), "ak:row-span-2 ak:size-10 ak:rounded-ui-md"],
    name: "ak:col-start-2 ak:row-start-1 ak:text-nav ak:font-(weight:--ui-weight-medium) ak:text-ink",
    status: "ak:col-start-3 ak:row-start-1 ak:pt-[3px]",
    masked: [
      "ak:col-start-2 ak:row-start-2 ak:font-code ak:text-[13px] ak:tracking-[0.18em]",
      "ak:whitespace-nowrap ak:text-muted",
    ],
    details: "ak:text-meta ak:leading-[1.6] ak:text-muted",
    actions: "ak:flex ak:flex-wrap ak:gap-ui-2",
  },
  variants: {
    state: {
      sealed: held,
      revoking: { ...held, icon: "ak:text-status-wait-ink" },
      missing: empty,
      revoked: empty,
    },
  },
  defaultVariants: { state: "sealed" },
});
