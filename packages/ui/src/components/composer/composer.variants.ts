import { fieldSurface } from "../../primitives/field/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * Where a message is written: the field, as wide as the room left, and its send button at its foot,
 * at the end. The field is the field surface every field shares, as tall as its lines, never
 * resized by hand, its placeholder, or the reason it is held, muted.
 */
export const composer = tv({
  slots: {
    root: "ak:m-0 ak:flex ak:items-end ak:gap-ui-2 ak:font-ui",
    input: [
      fieldSurface({ size: "md" }),
      "ak:block ak:h-auto ak:min-w-0 ak:flex-1 ak:resize-none ak:px-ui-3 ak:py-ui-2",
      "ak:leading-normal ak:placeholder:text-muted",
    ],
    send: "ak:shrink-0",
  },
});
