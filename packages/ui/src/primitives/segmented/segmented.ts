import { focusRing } from "../focus/index.ts";

/**
 * A few choices in one small raised group, a page's tabs or a site's mode: the group on a raised
 * step, and each choice muted until it is the one chosen (`data-active`, or `aria-checked` for a
 * radio), lit by a press of the ink.
 */
export const segmentedGroup = [
  "ak:box-border ak:inline-flex ak:gap-0.5 ak:rounded-ui-sm ak:bg-surface-2 ak:p-[3px]",
  "ak:shadow-ui-control",
];
export const segment = [
  "ak:rounded-[7px] ak:border-0 ak:bg-transparent ak:text-muted ak:cursor-pointer",
  "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
  "ak:not-data-disabled:hover:text-ink",
  "ak:data-active:bg-press ak:data-active:text-ink ak:aria-checked:bg-press ak:aria-checked:text-ink",
  focusRing,
];
