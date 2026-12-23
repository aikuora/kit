import { Collapsible } from "@base-ui/react/collapsible";
import type { ReactElement, ReactNode } from "react";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import { cn } from "../../utils/cn.ts";
import { disclosure } from "./disclosure.variants.ts";

const slots = disclosure();

export type RootProps = Omit<Collapsible.Root.Props, "className"> & { className?: string };

/**
 * Detail folded away under one line, open on demand, such as the technical detail of an action,
 * out of the way of the decision. It is closed unless `defaultOpen` or `open` says otherwise.
 */
export function Root({ className, ...rest }: RootProps): ReactElement {
  return <Collapsible.Root {...rest} className={cn(slots.root(), className)} />;
}

export type TriggerProps = Omit<Collapsible.Trigger.Props, "className"> & {
  className?: string;
  /** Who the detail is for, said at the line's end while it is closed, such as "For developers". */
  hint?: ReactNode;
};

/**
 * The line that opens and closes the detail: a button, pressed with Enter or Space, which tells a
 * screen reader whether the detail is open. It holds a glyph and its words, then the `hint`.
 */
export function Trigger({ className, hint, children, ...rest }: TriggerProps): ReactElement {
  return (
    <Collapsible.Trigger {...rest} className={cn(slots.trigger(), className)}>
      <span className={slots.words()}>{children}</span>
      {hint === undefined ? null : <span className={slots.hint()}>{hint}</span>}
      <ChevronRightGlyph className={slots.chevron()} />
    </Collapsible.Trigger>
  );
}

export type PanelProps = Omit<Collapsible.Panel.Props, "className"> & { className?: string };

/** The detail. Closed, it leaves the page unless `keepMounted` keeps it there, hidden. */
export function Panel({ className, ...rest }: PanelProps): ReactElement {
  return <Collapsible.Panel {...rest} className={cn(slots.panel(), className)} />;
}
