import { statusInk } from "../../primitives/status/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A secret shown once: the secret in a block of code, in the ink and the body's size, so it reads as
 * the one thing on the page to keep; under it the copy button and its line; then the notice. Several
 * secrets, such as recovery codes, are read in two columns on a field's ground. In a `row`, a short
 * key under its name, with the button at the row's end and the button's line under both.
 */
export const oneTimeSecret = tv({
  slots: {
    root: "ak:font-ui",
    value: "ak:text-body ak:text-ink",
    code: "ak:select-all",
    list: [
      "ak:m-0 ak:box-border ak:grid ak:list-none ak:grid-cols-2 ak:gap-x-ui-3 ak:gap-y-ui-2",
      "ak:rounded-ui-sm ak:border ak:border-solid ak:border-field-edge ak:bg-field-bg",
      "ak:px-ui-3 ak:py-ui-4 ak:text-center ak:font-code ak:text-nav ak:leading-[1.5] ak:text-ink",
      "ak:shadow-ui-well ak:select-all ak:[font-variant-ligatures:none] ak:[&_code]:[font:inherit]",
      "ak:[&>li]:min-w-0 ak:[&>li]:wrap-anywhere",
    ],
    listed: "ak:flex ak:flex-col ak:gap-ui-2",
    name: "ak:m-0 ak:text-meta ak:leading-[1.5] ak:text-muted",
    key: "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-1",
    keyCode: [
      "ak:font-code ak:text-meta ak:leading-[1.5] ak:text-ink ak:wrap-anywhere ak:select-all",
      "ak:[font-variant-ligatures:none]",
    ],
    act: "",
    note: "ak:text-meta ak:text-muted",
    actions: "ak:flex ak:flex-col ak:gap-ui-4",
    buttons: "ak:grid ak:auto-cols-fr ak:grid-flow-col ak:gap-ui-2",
    said: "ak:m-0 ak:leading-[1.5] ak:empty:-mt-ui-4",
  },
  variants: {
    layout: {
      stack: {
        root: "ak:flex ak:flex-col ak:gap-ui-4",
        act: "ak:flex ak:flex-wrap ak:items-center ak:gap-ui-3",
      },
      row: {
        root: "ak:grid ak:grid-cols-[minmax(0,1fr)_auto] ak:items-center ak:gap-x-ui-3",
        act: "ak:contents",
        note: "ak:col-span-full ak:not-empty:mt-ui-2",
      },
    },
    failed: { true: { note: statusInk({ status: "failure" }) } },
  },
  defaultVariants: { layout: "stack" },
});
