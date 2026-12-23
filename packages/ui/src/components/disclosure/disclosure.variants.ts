import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * Detail folded away under one line: an edge of the rule while it is closed; open, it sinks into
 * the well, and the chevron at the line's end turns down. The line says what is folded, quietly,
 * and, while closed, for whom.
 */
export const disclosure = tv({
  slots: {
    root: [
      "ak:box-border ak:rounded-ui-md ak:font-ui ak:shadow-[inset_0_0_0_1px_var(--ui-rule)]",
      "ak:data-open:bg-surface-sunk",
    ],
    trigger: [
      "ak:group/trigger ak:box-border ak:m-0 ak:flex ak:w-full ak:cursor-pointer ak:items-center",
      "ak:gap-ui-2 ak:rounded-ui-md ak:border-0 ak:bg-transparent ak:px-ui-4 ak:py-ui-3",
      "ak:text-left ak:font-ui ak:text-nav ak:text-muted ak:select-none",
      "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
      "ak:hover:text-ink ak:data-panel-open:text-ink ak:[&_svg]:size-3.5",
      focusRing,
    ],
    words: "ak:flex ak:min-w-0 ak:flex-1 ak:items-center ak:gap-ui-2",
    hint: "ak:text-[12px] ak:text-muted ak:group-data-panel-open/trigger:hidden",
    chevron: [
      "ak:shrink-0 ak:transition-transform ak:duration-(--ui-duration-fast) ak:ease-ui",
      "ak:motion-reduce:transition-none ak:group-data-panel-open/trigger:rotate-90",
    ],
    panel: "ak:box-border ak:px-ui-4 ak:pt-ui-1 ak:pb-ui-4",
  },
});
