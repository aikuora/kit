import { tile } from "../../primitives/tile/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * An agent's turn in a conversation: its round accent mark at the start of the line, and beside it,
 * in one column, its name, quietly, then all it said and did, each piece under the last.
 */
export const agentTurn = tv({
  slots: {
    root: "ak:flex ak:gap-ui-3 ak:font-ui",
    mark: tile({ shape: "round", size: "sm", look: "accent" }),
    content: "ak:flex ak:min-w-0 ak:flex-1 ak:flex-col ak:gap-ui-3",
    name: "ak:text-meta ak:leading-loose ak:text-muted",
    text: [
      "ak:m-0 ak:text-body ak:leading-normal ak:break-words ak:whitespace-pre-wrap ak:text-ink",
    ],
  },
});
