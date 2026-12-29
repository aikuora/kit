import { Field as BaseField } from "@base-ui/react/field";
import { createContext, use, useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import type { VariantProps } from "tailwind-variants";

import { AlertGlyph, EyeGlyph, EyeOffGlyph } from "../../primitives/icon/index.ts";
import { cn } from "../../utils/cn.ts";
import { Button } from "../button/index.ts";
import { control, description, error, label, password, root } from "./field.variants.ts";

/**
 * What the builder said of the field: that it is invalid, so its `Error` shows without being told to,
 * and that it is off, so what is in its control is too.
 */
const Said = createContext({ invalid: false, disabled: false });

export type RootProps = Omit<BaseField.Root.Props, "className"> & { className?: string };

/**
 * A field: one control with its label, what it is for and why its value was refused, joined so that
 * a screen reader says each with the control. `invalid` marks the value refused, as a server's
 * answer would; `validate`, or the control's own constraints such as `required`, refuse it in the
 * browser. `disabled` turns the control off and keeps its words readable.
 */
export function Root({ className, invalid, disabled, ...rest }: RootProps): ReactElement {
  return (
    <Said value={{ invalid: invalid === true, disabled: disabled === true }}>
      <BaseField.Root
        {...rest}
        invalid={invalid}
        disabled={disabled}
        className={cn(root(), className)}
      />
    </Said>
  );
}

export type LabelProps = Omit<BaseField.Label.Props, "className"> & { className?: string };

/** The control's name, above it; a click on it moves the focus into the control. */
export function Label({ className, ...rest }: LabelProps): ReactElement {
  return <BaseField.Label {...rest} className={cn(label(), className)} />;
}

export type ControlProps = Omit<BaseField.Control.Props, "className" | "size"> &
  VariantProps<typeof control> & {
    className?: string;
  };

/**
 * The input, which takes an input's own props: `type="password"` hides what is typed, and
 * `autoComplete` says whether the browser may fill it or offer to keep it. `size` sets its height
 * from the control scale, so it lines up with a button of the same size.
 */
export function Control({ size, className, ...rest }: ControlProps): ReactElement {
  return <BaseField.Control {...rest} className={cn(control({ size }), className)} />;
}

export type PasswordProps = Omit<ControlProps, "type"> & {
  /**
   * What the button inside the control is called, for a screen reader: it is pressed while the
   * password shows.
   * @default 'Show the password'
   */
  showLabel?: string;
};

/**
 * Hides a shown password as its form is sent, before the browser reads the form: what it sends as
 * plain text it may keep in the form's history. The input is changed at once and not in the next
 * draw, which would come after that; its value and the focus stay.
 */
function useHiddenOnceSent(
  shown: boolean,
  setShown: (shown: boolean) => void,
): RefObject<HTMLDivElement | null> {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = holder.current?.querySelector("input");
    const form = input?.form;
    if (!shown || !input || !form) {
      return;
    }
    const sent = () => {
      input.type = "password";
      setShown(false);
    };
    form.addEventListener("submit", sent, { capture: true });
    return () => form.removeEventListener("submit", sent, { capture: true });
  }, [shown, setShown]);
  return holder;
}

/**
 * A `Control` for a password, hidden as it is typed, with a button inside it that shows it and hides
 * it again. It is hidden too when its form is sent. Shown or hidden, no spelling checker reads it and no keyboard corrects it.
 */
export function Password({
  showLabel = "Show the password",
  className,
  disabled,
  ...rest
}: PasswordProps): ReactElement {
  const [shown, setShown] = useState(false);
  const holder = useHiddenOnceSent(shown, setShown);
  const field = use(Said);
  const slots = password();
  return (
    <div ref={holder} className={slots.root()}>
      <Control
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        {...rest}
        disabled={disabled}
        type={shown ? "text" : "password"}
        className={cn(slots.input(), className)}
      />
      <Button.Root
        square
        variant="ghost"
        aria-label={showLabel}
        aria-pressed={shown}
        disabled={disabled === true || field.disabled}
        onClick={() => setShown(!shown)}
        className={slots.reveal()}
      >
        {shown ? <EyeOffGlyph /> : <EyeGlyph />}
      </Button.Root>
    </div>
  );
}

export type DescriptionProps = Omit<BaseField.Description.Props, "className"> & {
  className?: string;
};

/** What the field is for, or what happens to what is entered, under the control. */
export function Description({ className, ...rest }: DescriptionProps): ReactElement {
  return <BaseField.Description {...rest} className={cn(description(), className)} />;
}

export type ErrorProps = Omit<BaseField.Error.Props, "className" | "children"> & {
  className?: string;
  /** Why the value was refused; unset, the words of the check that refused it. */
  children?: ReactNode;
};

/** The words of every check that refuses the value, one after the other. */
function refusal({ error: first, errors }: BaseField.Validity.State): string {
  return errors.length > 1 ? errors.join(" ") : first;
}

/**
 * Why the value was refused, under the control, after the failure's mark. It shows while the field
 * is `invalid`, or while the browser's checks or `validate` refuse the value, whose words it says
 * when it has none of its own; `match` names the one check it shows for. Hidden, it leaves the
 * document.
 */
export function Error({ className, match, children, ...rest }: ErrorProps): ReactElement {
  const { invalid } = use(Said);
  const slots = error();
  return (
    <BaseField.Error
      {...rest}
      match={match ?? (invalid ? true : undefined)}
      className={cn(slots.root(), className)}
    >
      <AlertGlyph className={slots.mark()} />
      <span>{children ?? <BaseField.Validity>{refusal}</BaseField.Validity>}</span>
    </BaseField.Error>
  );
}
