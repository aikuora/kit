import { createContext, use, useId } from "react";
import type { ReactElement, ReactNode } from "react";

import { ShieldCheckGlyph } from "../../primitives/icon/index.ts";
import type { Status as StatusValue } from "../../primitives/status/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { Disclosure } from "../disclosure/index.ts";
import type { DisclosureRootProps } from "../disclosure/index.ts";
import { Facts } from "../facts/index.ts";
import { Status as StatusWords } from "../status/index.ts";
import { approvalCard } from "./approval-card.variants.ts";

/**
 * Where an approval stands: waiting for an answer, being approved, approved, rejected, or expired
 * with no answer.
 */
export type ApprovalState = "waiting" | "approving" | "approved" | "rejected" | "expired";

/** The status each state reports, which the words of `Status` and their mark say. */
const STATUS_OF: Record<ApprovalState, StatusValue> = {
  waiting: "waiting",
  approving: "waiting",
  approved: "success",
  rejected: "neutral",
  expired: "neutral",
};

/** Whether an approval in `state` can still be answered. */
const isOpen = (state: ApprovalState): boolean => state === "waiting" || state === "approving";

/** What the card's parts draw by: its state, and the id of its title, which names the card. */
const Card = createContext<{ state: ApprovalState; titleId: string | undefined }>({
  state: "waiting",
  titleId: undefined,
});

export type RootProps = PartProps<"article"> & {
  /**
   * Where the approval stands: `waiting`, `approving`, `approved`, `rejected` or `expired`.
   * @default 'waiting'
   */
  state?: ApprovalState;
};

/**
 * A request to approve an effect, such as an AI agent asking to write somewhere: an article named
 * by its `Title`, which opens on the question and the exact values that leave. It holds a `Header`,
 * a `Lead`, a `Body` with each `Value`, the `Details` folded away and the `Answers`, then a `Note`.
 */
export function Root({ state = "waiting", ...rest }: RootProps): ReactElement {
  const titleId = useId();
  const named = rest["aria-label"] === undefined ? { "aria-labelledby": titleId } : {};
  const part = usePart("article", approvalCard().root(), rest, { ...named, "data-state": state });
  return <Card value={{ state, titleId }}>{part}</Card>;
}

export type HeaderProps = PartProps<"div">;

/** The card's head: its `Icon`, beside the answer's `Status` over the `Title`. */
export function Header(props: HeaderProps): ReactElement {
  return usePart("div", approvalCard().header(), props);
}

export type IconProps = PartProps<"span">;

/**
 * A glyph of what the effect does, such as a pen for a write, on a square tinted in the waiting
 * status while it can be answered, an edge alone once it cannot. Hidden from a screen reader.
 */
export function Icon(props: IconProps): ReactElement {
  const { state } = use(Card);
  return usePart("span", approvalCard({ open: isOpen(state) }).icon(), props, {
    "aria-hidden": true,
  });
}

export type StatusProps = PartProps<"span">;

/**
 * Where the approval stands, in your words, such as "Waiting for your approval" or "Approved by you
 * at 14:06", after the mark of its status: waiting while it waits or is being approved, success
 * once approved, none once rejected or expired. A screen reader is told when the words change.
 */
export function Status({ className, ...rest }: StatusProps): ReactElement {
  const { state } = use(Card);
  return (
    <StatusWords.Root
      role="status"
      {...rest}
      status={STATUS_OF[state]}
      className={approvalCard().status({ className })}
    />
  );
}

export type TitleProps = PartProps<"h3">;

/** The question, such as "Let the assistant write to your calendar?", which names the card. */
export function Title(props: TitleProps): ReactElement {
  const { titleId } = use(Card);
  return usePart("h3", approvalCard().title(), { id: titleId, ...props });
}

export type LeadProps = PartProps<"p">;

/** What comes next, such as "It sends exactly this, and nothing else:". */
export function Lead(props: LeadProps): ReactElement {
  return usePart("p", approvalCard().lead(), props);
}

export type BodyProps = PartProps<"div">;

/** What leaves and how to answer: each `Value`, the `Details`, the `Answers`, one under the other. */
export function Body(props: BodyProps): ReactElement {
  return usePart("div", approvalCard().body(), props);
}

export type ValueProps = Omit<PartProps<"dl">, "children"> & {
  /** The value's name, as the request names it, set in the code font. */
  name: ReactNode;
  /** Where the value travels, such as "Sent in the request’s body", after its name. */
  travel?: ReactNode;
  /**
   * The value exactly as it leaves, as JSON, such as `"hello"` with its quotes; it is never
   * reformatted, and breaks anywhere to stay whole on a narrow screen.
   */
  children: string;
};

/** One value that leaves, with its name and where it travels, in a well sunk below the card. */
export function Value({ name, travel, children, className, ...rest }: ValueProps): ReactElement {
  const slots = approvalCard();
  return (
    <Facts.Root {...rest} className={slots.value({ className })}>
      <Facts.Item>
        <Facts.Label>
          <span className={slots.valueName()}>{name}</span>
          {travel === undefined ? null : <> · {travel}</>}
        </Facts.Label>
        <Facts.Value mono className={slots.valueText()}>
          {children}
        </Facts.Value>
      </Facts.Item>
    </Facts.Root>
  );
}

export type DetailsProps = Omit<DisclosureRootProps, "children"> & {
  /**
   * The words of the line that opens the detail.
   * @default 'Details'
   */
  label?: ReactNode;
  /** Who the detail is for, said at the line's end while it is closed, such as "For developers". */
  hint?: ReactNode;
  /** The detail, such as the tool, the method and the address the request goes to. */
  children?: ReactNode;
};

/**
 * The technical detail of the request, such as "add_event · POST https://api.calendar.example",
 * folded under a line closed until the person opens it, by pointer or by keyboard, so the card
 * opens on the question and what leaves. The detail is set in the code font.
 */
export function Details({
  label = "Details",
  hint,
  children,
  ...rest
}: DetailsProps): ReactElement {
  return (
    <Disclosure.Root {...rest}>
      <Disclosure.Trigger hint={hint}>{label}</Disclosure.Trigger>
      <Disclosure.Panel>
        <p className={approvalCard().request()}>{children}</p>
      </Disclosure.Panel>
    </Disclosure.Root>
  );
}

export type AnswersProps = PartProps<"div">;

/**
 * The answers, `Reject` and `Approve`, at the end of their line, or sharing it on a phone. They
 * leave the card once it is answered or expired.
 */
export function Answers(props: AnswersProps): ReactElement | null {
  const { state } = use(Card);
  const part = usePart("div", approvalCard().answers(), props);
  return isOpen(state) ? part : null;
}

export type AnswerProps = Omit<ButtonRootProps, "variant">;

/** The answer that approves, in the accent; it turns while the approval is being made. */
export function Approve({ children = "Approve", ...rest }: AnswerProps): ReactElement {
  const { state } = use(Card);
  return (
    <Button.Root variant="primary" {...rest} loading={state === "approving" || rest.loading}>
      {children}
    </Button.Root>
  );
}

/** The answer that rejects; it is turned off while the approval is being made. */
export function Reject({ children = "Reject", ...rest }: AnswerProps): ReactElement {
  const { state } = use(Card);
  return (
    <Button.Root variant="secondary" {...rest} disabled={state === "approving" || rest.disabled}>
      {children}
    </Button.Root>
  );
}

export type NoteProps = PartProps<"p">;

/**
 * A line at the card's foot about what happens, such as "Nothing is sent until you approve.", after
 * a shield while the approval can be answered.
 */
export function Note({ children, ...rest }: NoteProps): ReactElement {
  const { state } = use(Card);
  return usePart("p", approvalCard().note(), rest, {
    children: (
      <>
        {isOpen(state) ? <ShieldCheckGlyph /> : null}
        {children}
      </>
    ),
  });
}
