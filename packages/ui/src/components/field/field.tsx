import { Field as BaseField } from "@base-ui/react/field";
import { createContext, use } from "react";
import type { ReactElement, ReactNode } from "react";
import type { VariantProps } from "tailwind-variants";

import { AlertGlyph } from "../../primitives/icon/index.ts";
import { cn } from "../../utils/cn.ts";
import { control, description, error, label, root } from "./field.variants.ts";

/** Whether the builder marked the field invalid, so its `Error` shows without being told to. */
const Invalid = createContext(false);

export type RootProps = Omit<BaseField.Root.Props, "className"> & { className?: string };

/**
 * A field: one control with its label, what it is for and why its value was refused, joined so that
 * a screen reader says each with the control. `invalid` marks the value refused, as a server's
 * answer would; `validate`, or the control's own constraints such as `required`, refuse it in the
 * browser. `disabled` turns the control off and keeps its words readable.
 */
export function Root({ className, invalid, ...rest }: RootProps): ReactElement {
  return (
    <Invalid value={invalid === true}>
      <BaseField.Root {...rest} invalid={invalid} className={cn(root(), className)} />
    </Invalid>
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
  const invalid = use(Invalid);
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
