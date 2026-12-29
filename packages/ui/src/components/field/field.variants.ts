import { enteredText, fieldSurface } from "../../primitives/field/index.ts";
import { fieldLabel } from "../../primitives/label/index.ts";
import { message } from "../../primitives/message/index.ts";
import { tv } from "../../utils/cn.ts";

/** The field's parts in one column: its name, the control, then what is said about it. */
export const root = tv({ base: "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-2" });

export const label = tv({ base: [fieldLabel, "ak:self-start"] });

/** The input, on the field surface every field shares, as wide as the field. */
export const control = tv({
  base: "ak:w-full ak:min-w-0 ak:px-ui-3 ak:placeholder:text-muted",
  variants: {
    size: {
      sm: [fieldSurface({ size: "sm" }), enteredText],
      md: [fieldSurface({ size: "md" }), enteredText],
      lg: [fieldSurface({ size: "lg" }), enteredText],
    },
  },
  defaultVariants: { size: "md" },
});

/**
 * A password's control: the input, with room at its end for the button that shows what is typed,
 * which sits inside the input's edge at any height. Edge draws a button of its own there, left out.
 */
export const password = tv({
  slots: {
    root: "ak:relative",
    input: "ak:pe-(--ui-control-lg) ak:[&::-ms-reveal]:hidden",
    reveal: [
      "ak:absolute ak:inset-y-0.5 ak:end-0.5 ak:h-auto",
      "ak:rounded-[calc(var(--ui-radius-sm)_-_2px)]",
    ],
  },
});

export const description = tv({ base: message({ tone: "hint" }).root() });

/** Why the value was refused: the failure's mark, then the words. */
export const error = tv({
  slots: {
    root: message({ tone: "error" }).root(),
    mark: message({ tone: "error" }).mark(),
  },
});
