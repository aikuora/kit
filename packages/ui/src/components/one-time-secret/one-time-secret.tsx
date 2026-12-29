import { use, useId, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { AlertGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { CodeBlock } from "../code-block/index.ts";
import { Notice as NoticeLine } from "../notice/index.ts";
import { SecretContext } from "./context.ts";
import type { Copying } from "./context.ts";
import { oneTimeSecret } from "./one-time-secret.variants.ts";

export { Actions, Copy, Download } from "./actions.tsx";
export type { ActionsProps, CopyProps, DownloadProps } from "./actions.tsx";

const look = oneTimeSecret();

export type RootProps = PartProps<"div"> & {
  /** The secret, shown whole, once; or several, such as a person's recovery codes. */
  value: string | readonly string[];
  /**
   * `stack` sets the secret over its button; `row` sets a short one under its name, with the button
   * at the end of the row, for a key that is the second way to do something.
   * @default 'stack'
   */
  layout?: "stack" | "row";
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
 * Several secrets are copied one to a line, and `Download` saves them as a file.
 */
export function Root({
  value,
  layout = "stack",
  copied,
  defaultCopied = false,
  onCopiedChange,
  ...rest
}: RootProps): ReactElement {
  const [own, setOwn] = useState<Copying>(defaultCopied ? "copied" : "ready");
  const kept = copied === undefined ? own : copied ? "copied" : "ready";
  const copying = own === "failed" ? "failed" : kept;
  const text = typeof value === "string" ? value : value.join("\n");
  // A page served without TLS has no clipboard to write to: that throws, and counts as refused.
  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => {
          setOwn("copied");
          onCopiedChange?.(true);
          return true;
        },
        () => {
          setOwn("failed");
          return false;
        },
      );
  const part = usePart("div", oneTimeSecret({ layout }).root(), rest, { "data-copying": copying });
  return <SecretContext value={{ value, text, layout, copying, copy }}>{part}</SecretContext>;
}

export type ValueProps = Omit<PartProps<"div">, "children"> & {
  /** What the secret is, above it, such as "web-app’s secret". */
  label?: ReactNode;
};

/**
 * The secret, whole, in a block of code that breaks it anywhere rather than hide a part of it on a
 * narrow screen; a click selects all of it, for copying it by hand. Several are a list in two
 * columns, which takes an `aria-label` when it shows no `label`.
 */
export function Value({ label, ...rest }: ValueProps): ReactElement {
  const { value, text, layout } = use(SecretContext);
  if (typeof value !== "string") {
    return <Several {...rest} label={label} values={value} />;
  }
  if (layout === "row") {
    return <Key {...rest} label={label} />;
  }
  return (
    <CodeBlock.Root {...rest}>
      {label === undefined ? null : <CodeBlock.Label>{label}</CodeBlock.Label>}
      <CodeBlock.Pre wrap className={look.value()}>
        <code className={look.code()}>{text}</code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

/** Several secrets, in a list of two columns, under their name when they have one. */
function Several({
  label,
  values,
  ...rest
}: ValueProps & { values: readonly string[] }): ReactElement {
  const id = useId();
  const named = label === undefined ? {} : { "aria-labelledby": id };
  const list = usePart("ol", look.list(), rest, {
    role: "list",
    ...named,
    children: values.map((value, index) => (
      <li key={index}>
        <code>{value}</code>
      </li>
    )),
  });
  return label === undefined ? (
    list
  ) : (
    <div className={look.listed()}>
      <p id={id} className={look.name()}>
        {label}
      </p>
      {list}
    </div>
  );
}

/** A short key under its name, in small type, for the start of a row. */
function Key({ label, ...rest }: ValueProps): ReactElement {
  const { text } = use(SecretContext);
  return usePart("div", look.key(), rest, {
    children: (
      <>
        {label === undefined ? null : <span className={look.name()}>{label}</span>}
        <code className={look.keyCode()}>{text}</code>
      </>
    ),
  });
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
