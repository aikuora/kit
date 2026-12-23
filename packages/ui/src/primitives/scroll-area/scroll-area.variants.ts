import { tv } from "../../utils/cn.ts";

/**
 * A region that scrolls with no bar drawn: a wheel, a finger or the keyboard still scrolls it. An
 * edge with more content beyond it fades out, a little deeper than a line, and only while there is.
 * The fade is a mask, so it fades whatever the region is drawn on.
 */
export const scrollArea = tv({
  base: [
    "ak:overflow-y-auto ak:[scrollbar-width:none] ak:[&::-webkit-scrollbar]:hidden",
    "ak:[--ui-fade-top:0px] ak:[--ui-fade-bottom:0px]",
    "ak:data-overflow-top:[--ui-fade-top:var(--ui-space-6)]",
    "ak:data-overflow-bottom:[--ui-fade-bottom:var(--ui-space-6)]",
    "ak:[mask-image:linear-gradient(to_bottom,transparent,var(--ui-bg)_var(--ui-fade-top),var(--ui-bg)_calc(100%_-_var(--ui-fade-bottom)),transparent)]",
  ],
});
