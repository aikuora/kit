import { createContext, use, useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { ArrowRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { composer } from "./composer.variants.ts";

const look = composer();

/** What the composer's parts share: the message written so far, and why it is held, if it is. */
interface Draft {
  value: string;
  write: (value: string) => void;
  held: string | undefined;
}

const DraftContext = createContext<Draft>({ value: "", write: () => {}, held: undefined });

export type RootProps = Omit<PartProps<"form">, "onSubmit" | "defaultValue"> & {
  /** The message written so far, when you keep it; unset, the composer keeps it itself. */
  value?: string;
  /**
   * The message the composer starts with, when it keeps it itself.
   * @default ''
   */
  defaultValue?: string;
  /** Called with the message as the person writes it. */
  onValueChange?: (value: string) => void;
  /**
   * Called with the message, trimmed, when the person sends it: never while it is held or empty.
   * The composer then empties itself, unless you keep its `value`.
   */
  onSend?: (message: string) => void;
  /**
   * Why nothing can be sent now, such as "The assistant is working on its answer…": said in the
   * field in place of its placeholder, while the field and its button are turned off. Unset while
   * the person may write.
   */
  held?: string | undefined;
};

/**
 * Where a person writes a message and sends it: a form that holds its `Input` and its `Send`
 * button, side by side. It sends the message trimmed, never an empty one, and nothing while it is
 * `held`.
 */
export function Root({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  held,
  ...rest
}: RootProps): ReactElement {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const write = (next: string) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = current.trim();
    if (held !== undefined || message === "") {
      return;
    }
    onSend?.(message);
    if (value === undefined) {
      setOwn("");
    }
  };
  const part = usePart("form", look.root(), rest, { onSubmit: send });
  return <DraftContext value={{ value: current, write, held }}>{part}</DraftContext>;
}

export type InputProps = Omit<
  PartProps<"textarea">,
  "value" | "defaultValue" | "onChange" | "disabled"
> & {
  /**
   * The field's name, said to a screen reader, since the field shows none.
   * @default 'Message'
   */
  label?: string;
};

/**
 * The field the message is written in, as tall as `rows` lines, two unless set; Enter starts a new
 * line. While the composer is held it is turned off, and says why in place of its `placeholder`.
 */
export function Input({
  label = "Message",
  placeholder,
  rows = 2,
  ...rest
}: InputProps): ReactElement {
  const { value, write, held } = use(DraftContext);
  return usePart("textarea", look.input(), rest, {
    "aria-label": label,
    rows,
    value,
    onChange: (event: { currentTarget: HTMLTextAreaElement }) => write(event.currentTarget.value),
    disabled: held !== undefined,
    placeholder: held ?? placeholder,
  });
}

export type SendProps = Omit<ButtonRootProps, "type" | "disabled"> & {
  /**
   * The button's name, said to a screen reader, since it shows a glyph alone.
   * @default 'Send'
   */
  label?: string;
};

/**
 * The button that sends the message: an arrow in the accent, unless you give it another glyph.
 * It is turned off while the composer is held or its message is empty.
 */
export function Send({ label = "Send", children, className, ...rest }: SendProps): ReactElement {
  const { value, held } = use(DraftContext);
  return (
    <Button.Root
      variant="primary"
      size="lg"
      square
      {...rest}
      type="submit"
      aria-label={label}
      disabled={held !== undefined || value.trim() === ""}
      className={look.send({ className })}
    >
      {children ?? <ArrowRightGlyph />}
    </Button.Root>
  );
}
