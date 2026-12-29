import { lifted } from "../../primitives/lift/index.ts";
import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A request to approve an effect, as a card on the first surface: its head, a mark of what it does
 * beside the answer's status and the question; then what leaves, each value exactly as it leaves in
 * a well sunk below the card, the detail folded away, the answers at the end of their line, and a
 * note at the foot. While it waits for an answer its mark is tinted in the waiting status; answered
 * or expired, the mark is an edge alone.
 */
export const approvalCard = tv({
  slots: {
    root: [
      "ak:box-border ak:flex ak:flex-col ak:gap-ui-4 ak:rounded-ui-lg ak:bg-surface-1 ak:p-ui-4",
      "ak:font-ui ak:shadow-ui-1 ak:sm:p-ui-5",
      lifted,
    ],
    header: [
      "ak:grid ak:grid-cols-[auto_minmax(0,1fr)] ak:items-center ak:gap-x-ui-3 ak:gap-y-ui-1",
    ],
    icon: "ak:row-span-2",
    status: "ak:col-start-2 ak:justify-self-start",
    title: "ak:col-start-2 ak:m-0 ak:text-title ak:font-(weight:--ui-weight-medium) ak:text-ink",
    lead: "ak:m-0 ak:text-nav ak:text-muted",
    body: "ak:flex ak:flex-col ak:gap-ui-3",
    value: "ak:rounded-ui-md ak:bg-surface-sunk ak:px-ui-4 ak:py-ui-3 ak:shadow-ui-well",
    valueName: "ak:font-code",
    valueText: "ak:text-lead ak:wrap-anywhere ak:whitespace-pre-wrap",
    request: "ak:m-0 ak:font-code ak:text-meta ak:wrap-anywhere ak:text-muted",
    answers: "ak:flex ak:gap-ui-3 ak:sm:justify-end ak:max-sm:[&>*]:flex-1",
    note: "ak:m-0 ak:flex ak:items-center ak:gap-ui-2 ak:text-meta ak:text-muted",
  },
  variants: {
    open: {
      true: { icon: tile({ look: "waiting" }) },
      false: { icon: tile({ look: "outline" }) },
    },
  },
  defaultVariants: { open: true },
});
