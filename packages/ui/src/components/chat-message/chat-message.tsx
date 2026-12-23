import { createContext, use } from "react";
import type { ReactElement } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Status } from "../status/index.ts";
import { chatMessage } from "./chat-message.variants.ts";

const look = chatMessage();

/** Whether the message around a part never reached its recipient. */
const NotSent = createContext(false);

export type RootProps = PartProps<"div"> & {
  /**
   * The message never reached its recipient: its `Unsent` part says so under it.
   * @default false
   */
  unsent?: boolean;
};

/**
 * A person's message in a conversation, at the end of the line: its `Text`, and its `Unsent` words
 * when it never reached its recipient.
 */
export function Root({ unsent = false, ...rest }: RootProps): ReactElement {
  const part = usePart("div", look.root(), rest, { "data-unsent": unsent ? "" : undefined });
  return <NotSent value={unsent}>{part}</NotSent>;
}

export type TextProps = PartProps<"p"> & {
  /**
   * Who wrote the message, said to a screen reader before it, since the page shows it only by the
   * message's place.
   * @default 'You said'
   */
  label?: string;
};

/** The message's words, on a raised bubble, kept as they were written, line breaks included. */
export function Text({ label = "You said", children, ...rest }: TextProps): ReactElement {
  return usePart("p", look.text(), rest, {
    children: (
      <>
        <Hidden>{`${label}: `}</Hidden>
        {children}
      </>
    ),
  });
}

export type UnsentProps = Omit<PartProps<"span">, "children"> & {
  /**
   * What the person reads under a message that never reached its recipient.
   * @default 'Not sent'
   */
  children?: string;
};

/**
 * Under the message, while the `Root` is `unsent`: the failure's mark and words, "Not sent" unless
 * yours say otherwise. It draws nothing while the message was sent.
 */
export function Unsent({
  children = "Not sent",
  className,
  ...rest
}: UnsentProps): ReactElement | null {
  if (!use(NotSent)) {
    return null;
  }
  return (
    <Status.Root {...rest} status="failure" className={look.unsent({ className })}>
      {children}
    </Status.Root>
  );
}
