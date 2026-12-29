import { OTPField } from "@base-ui/react/otp-field";
import type { ClipboardEvent, ReactElement } from "react";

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

/** Whether `text` brings a whole code, whatever parts its groups. */
const isWhole = (text: string, length: number): boolean =>
  text.replaceAll(/[^\p{L}\p{N}]/gu, "").length >= length;

/** The pastes handed from one place to another, which whoever uses the field already heard of. */
const handed = new WeakSet<Event>();

/**
 * Hands a whole code pasted in a later place to the first one. Base UI writes a paste from the place
 * that has the focus, so a new code pasted over a refused one would leave a mix of both.
 */
function pasteFromFirst(event: ClipboardEvent<HTMLElement>, length: number): void {
  const first = event.currentTarget.querySelector("input");
  const { clipboardData } = event;
  if (event.target === first || !isWhole(clipboardData.getData("text/plain"), length)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const paste = new window.ClipboardEvent("paste", { bubbles: true, cancelable: true });
  // Firefox's constructor takes no `clipboardData`, and would hand over an empty paste.
  Object.defineProperty(paste, "clipboardData", { value: clipboardData });
  handed.add(paste);
  first?.dispatchEvent(paste);
}

/**
 * Leaves Backspace on a full last place to the browser, which empties it and stays. Base UI moves to
 * the place before, so the digit typed next would replace a good one.
 */
const correctLast: NonNullable<OTPField.Input.Props["onKeyDown"]> = (event) => {
  const place = event.currentTarget;
  const empties = event.key === "Backspace" && !event.ctrlKey && !event.metaKey;
  if (empties && place.value !== "" && !event.nativeEvent.isComposing) {
    place.select();
    event.preventBaseUIHandler();
  }
};

/**
 * A short code, such as the one an email or an authenticator app gives: one place per character, the
 * focus moving on as each fills. Inside a `Field.Root`, the field's label names it and its error
 * marks it. A whole code pasted in any place, or the one the browser or a phone offers, fills them
 * all and replaces what they had. Backspace in the last place, when it is
 * full, empties it and stays there.
 * Digits alone, unless `validationType` says otherwise.
 */
export function Root({
  length = LENGTH,
  placeLabel = nameOf,
  className,
  onPasteCapture,
  ...rest
}: RootProps): ReactElement {
  return (
    <OTPField.Root
      {...rest}
      length={length}
      className={cn(look.root(), className)}
      onPasteCapture={(event) => {
        if (handed.has(event.nativeEvent)) {
          return;
        }
        onPasteCapture?.(event);
        if (!event.defaultPrevented) {
          pasteFromFirst(event, length);
        }
      }}
    >
      {Array.from({ length }, (_, index) => (
        <OTPField.Input
          key={index}
          aria-label={index === 0 ? undefined : placeLabel(index + 1, length)}
          className={look.place()}
          onKeyDown={index === length - 1 ? correctLast : undefined}
        />
      ))}
    </OTPField.Root>
  );
}
