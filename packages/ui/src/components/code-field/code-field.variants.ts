import { enteredText, fieldSurface } from "../../primitives/field/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A code's places in one row, from one side of the field to the other: each a field of its own, as
 * wide as it is high, that shrinks before it leaves a narrow screen. On a phone they are a step
 * larger, for a finger.
 */
export const codeField = tv({
  slots: {
    root: "ak:flex ak:w-full ak:min-w-0 ak:justify-between ak:gap-ui-2",
    place: [
      fieldSurface({ size: "lg" }),
      "ak:h-auto ak:w-(--ui-control-lg) ak:min-w-0 ak:aspect-square ak:p-0 ak:text-center",
      "ak:text-title ak:tabular-nums ak:max-sm:w-ui-7",
      enteredText,
    ],
  },
});
