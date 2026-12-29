import { tv } from "../../utils/cn.ts";

/**
 * A code's marks, dark in both modes, on a light plate with round corners and an edge of the rule.
 * Its colors hold where the system forces its own, since a reader needs them.
 */
export const qrCode = tv({
  base: [
    "ak:box-border ak:block ak:size-42 ak:max-w-full ak:rounded-ui-md ak:border ak:border-solid",
    "ak:border-rule ak:bg-qr-plate ak:text-near-black ak:forced-color-adjust-none",
  ],
});
