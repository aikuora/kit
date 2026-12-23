import { createContext, use, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { AlertGlyph, CheckGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { CodeBlock } from "../code-block/index.ts";
import { Notice as NoticeLine } from "../notice/index.ts";
import { oneTimeSecret } from "./one-time-secret.variants.ts";

const look = oneTimeSecret();

/** Where copying the secret stands: not tried, done, or refused by the browser. */
type Copying = "ready" | "copied" | "failed";

/** What the parts share: the secret, and whether it was copied. */
interface Shown {
  value: string;
  copying: Copying;
  copy: () => void;
}

const SecretContext = createContext<Shown>({ value: "", copying: "ready", copy: () => {} });

export type RootProps = PartProps<"div"> & {
  /** The secret, shown whole, once. */
  value: string;
  /** Whether the secret was copied, when you keep it; unset, the secret keeps it itself. */
  copied?: boolean;
  /**
   * Whether the secret starts as copied, when it keeps it itself.
   * @default false
   */
  defaultCopied?: boolean;
  /** Called with `true` once the secret is on the clipboard. */
  onCopiedChange?: (copied: boolean) => void;
};

/**
 * A secret shown only this once, such as an app's secret just made: its `Value` whole, a `Copy`
 * button that puts it on the clipboard and says so, and a `Notice` that it will not be shown again.
 */
export function Root({
  value,
  copied,
  defaultCopied = false,
  onCopiedChange,
  ...rest
}: RootProps): ReactElement {
  const [own, setOwn] = useState<Copying>(defaultCopied ? "copied" : "ready");
  const kept = copied === undefined ? own : copied ? "copied" : "ready";
  const copying = own === "failed" ? "failed" : kept;
  // A page served without TLS has no clipboard to write to: that throws, and counts as refused.
  const copy = () => {
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(
        () => {
          setOwn("copied");
          onCopiedChange?.(true);
        },
        () => setOwn("failed"),
      );
  };
  const part = usePart("div", look.root(), rest, { "data-copying": copying });
  return <SecretContext value={{ value, copying, copy }}>{part}</SecretContext>;
}

export type ValueProps = Omit<PartProps<"div">, "children"> & {
  /** What the secret is, above it, such as "web-app’s secret". */
  label?: ReactNode;
};

/**
 * The secret, whole, in a block of code that breaks it anywhere rather than hide a part of it on a
 * narrow screen; a click selects all of it, for copying it by hand.
 */
export function Value({ label, ...rest }: ValueProps): ReactElement {
  const { value } = use(SecretContext);
  return (
    <CodeBlock.Root {...rest}>
      {label === undefined ? null : <CodeBlock.Label>{label}</CodeBlock.Label>}
      <CodeBlock.Pre wrap className={look.value()}>
        <code className={look.code()}>{value}</code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

export type CopyProps = Omit<ButtonRootProps, "onClick" | "children"> & {
  /**
   * The button's words before it copies.
   * @default 'Copy'
   */
  children?: ReactNode;
  /**
   * The button's words once it copied.
   * @default 'Copied'
   */
  copiedLabel?: ReactNode;
  /**
   * What the line beside the button says once it copied, which a screen reader is told.
   * @default 'It’s on your clipboard.'
   */
  copiedNote?: ReactNode;
  /**
   * What the line says when the browser refuses to copy, which a screen reader is told.
   * @default 'It couldn’t be copied. Select it and copy it by hand.'
   */
  failedNote?: ReactNode;
};

/**
 * The button that puts the secret on the clipboard, its words alone until it copied, then a tick
 * before them; beside it, a line that says it is on the clipboard, or that the browser refused.
 */
export function Copy({
  children = "Copy",
  copiedLabel = "Copied",
  copiedNote = "It’s on your clipboard.",
  failedNote = "It couldn’t be copied. Select it and copy it by hand.",
  ...rest
}: CopyProps): ReactElement {
  const { copying, copy } = use(SecretContext);
  const copied = copying === "copied";
  const notes: Record<Copying, ReactNode> = { ready: "", copied: copiedNote, failed: failedNote };
  return (
    <div className={look.copy()}>
      <Button.Root {...rest} onClick={copy}>
        {copied ? (
          <Button.Icon>
            <CheckGlyph />
          </Button.Icon>
        ) : null}
        {copied ? copiedLabel : children}
      </Button.Root>
      <span role="status" className={look.note({ failed: copying === "failed" })}>
        {notes[copying]}
      </span>
    </div>
  );
}

export type NoticeProps = PartProps<"div">;

/**
 * That the secret is shown only now, on the waiting status's tint after a warning, "Shown only now.
 * No one can see it again, not even you." unless your words say more.
 */
export function Notice({
  children = "Shown only now. No one can see it again, not even you.",
  ...rest
}: NoticeProps): ReactElement {
  return (
    <NoticeLine.Root {...rest} status="waiting">
      <NoticeLine.Icon>
        <AlertGlyph />
      </NoticeLine.Icon>
      {children}
    </NoticeLine.Root>
  );
}
