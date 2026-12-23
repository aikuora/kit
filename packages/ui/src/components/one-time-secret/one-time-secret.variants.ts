import { statusInk } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A secret shown once: the secret in a block of code, in the ink and the body's size, so it reads as
 * the one thing on the page to keep; under it the copy button and its line; then the notice.
 */
export const oneTimeSecret = tv({
  slots: {
    root: "ak:flex ak:flex-col ak:gap-ui-4 ak:font-ui",
    value: "ak:text-body ak:text-ink",
    code: "ak:select-all",
    copy: "ak:flex ak:flex-wrap ak:items-center ak:gap-ui-3",
    note: "ak:text-meta ak:text-muted",
  },
  variants: {
    failed: { true: { note: statusInk({ status: "failure" }) } },
  },
});
