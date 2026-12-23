import { tv } from "../../utils/cn.ts";

export const root = tv({ base: "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-1 ak:font-ui" });
export const label = tv({
  base: "ak:flex ak:items-center ak:gap-ui-2 ak:text-meta ak:leading-snug ak:text-muted",
});

/** The figure: large and light, in the display weight, its digits all as wide. */
export const value = tv({
  base: [
    "ak:flex ak:items-baseline ak:gap-ui-2 ak:text-[28px] ak:leading-[1.1] ak:text-ink",
    "ak:font-(weight:--ui-weight-display) ak:tracking-(--ui-tracking-heading) ak:tabular-nums",
  ],
});

/** What the figure counts, beside it at the body's size, so the figure stays what reads first. */
export const unit = tv({
  base: "ak:text-body ak:tracking-normal ak:font-(weight:--ui-weight-body) ak:text-muted",
});
export const detail = tv({ base: "ak:text-meta ak:leading-snug ak:text-muted" });
