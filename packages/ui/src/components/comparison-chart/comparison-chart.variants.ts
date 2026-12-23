import { focusRing } from "../../primitives/focus/index.ts";
import { chosenLook, pointerLayer } from "../../primitives/interaction/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A comparison: the choice of a measure over it, then a row per item 40 px high with 8 px between
 * rows, or at a small control's height with 4 px between them when compact, its name, a bar 10 px
 * high as long as its share of the highest and its value, and under them whether more or less is
 * better, muted. A row a person can pick is a button, lit under the pointer and lit as chosen while
 * it is the one picked.
 */
export const comparisonChart = tv({
  slots: {
    root: "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-2 ak:font-ui",
    rows: "ak:grid ak:grid-cols-[minmax(0,max-content)_minmax(0,1fr)_max-content]",
    row: [
      "ak:col-span-3 ak:grid ak:grid-cols-subgrid ak:items-center ak:gap-x-ui-2",
      "ak:box-border ak:rounded-ui-sm ak:border-0 ak:bg-transparent ak:px-ui-2",
      "ak:font-ui ak:text-nav ak:text-ink",
    ],
    name: "ak:truncate",
    drawing: "ak:h-2.5 ak:w-full",
    value: "ak:text-end ak:tabular-nums",
    note: "ak:m-0 ak:px-ui-2 ak:text-meta ak:text-muted",
  },
  variants: {
    density: {
      comfortable: { rows: "ak:gap-y-ui-2", row: "ak:h-10" },
      compact: { rows: "ak:gap-y-ui-1", row: "ak:h-8" },
    },
    pickable: { true: { row: ["ak:cursor-pointer ak:text-start", focusRing] } },
    picked: { true: { row: chosenLook }, false: {} },
    best: {
      true: { drawing: "ak:fill-chart-1 ak:forced-colors:fill-current" },
      false: { drawing: "ak:fill-line-dim ak:forced-colors:fill-current" },
    },
  },
  compoundVariants: [{ pickable: true, picked: false, class: { row: pointerLayer } }],
});
