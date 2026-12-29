import { OTPField } from "@base-ui/react/otp-field";
import type { ReactElement } from "react";

import { cn } from "../../utils/cn.ts";
import { codeField } from "./code-field.variants.ts";

const look = codeField();

/** How many places a code has unless told otherwise, as those an email or an app gives. */
const LENGTH = 6;

const nameOf = (place: number, length: number): string => `Character ${place} of ${length}`;

export type RootProps = Omit<OTPField.Root.Props, "className" | "children" | "length"> & {
  className?: string;
  /**
   * How many characters the code has, one to a place.
   * @default 6
   */
  length?: number;
  /**
   * What a screen reader calls each place after the first, which the field's label names.
   * @default (place, length) => `Character ${place} of ${length}`
   */
  placeLabel?: (place: number, length: number) => string;
};

/**
 * A short code, such as the one an email or an authenticator app gives: one place per character, the
 * focus moving on as each fills. Inside a `Field.Root`, the field's label names it and its error
 * marks it. A code pasted in any place, or the one the browser or a phone offers, fills them all.
 * Digits alone, unless `validationType` says otherwise.
 */
export function Root({
  length = LENGTH,
  placeLabel = nameOf,
  className,
  ...rest
}: RootProps): ReactElement {
  return (
    <OTPField.Root {...rest} length={length} className={cn(look.root(), className)}>
      {Array.from({ length }, (_, index) => (
        <OTPField.Input
          key={index}
          aria-label={index === 0 ? undefined : placeLabel(index + 1, length)}
          className={look.place()}
        />
      ))}
    </OTPField.Root>
  );
}
