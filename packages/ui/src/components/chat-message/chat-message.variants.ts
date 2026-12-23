import { tv } from "../../utils/cn.ts";

/**
 * A person's message in a conversation: at the end of the line, on a raised bubble, its words kept
 * as written, line breaks included; under it, when it never reached its recipient, the failure's
 * words.
 */
export const chatMessage = tv({
  slots: {
    root: "ak:flex ak:flex-col ak:items-end ak:gap-ui-1 ak:font-ui",
    text: [
      "ak:m-0 ak:box-border ak:max-w-4/5 ak:rounded-ui-lg ak:bg-surface-2 ak:px-ui-4 ak:py-ui-3",
      "ak:text-body ak:leading-normal ak:break-words ak:whitespace-pre-wrap ak:text-ink",
      "ak:shadow-ui-1",
    ],
    unsent: "ak:text-meta",
  },
});
