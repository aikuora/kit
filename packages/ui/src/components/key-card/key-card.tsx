import { createContext, use } from "react";
import type { ReactElement } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { KeyGlyph, LockGlyph } from "../../primitives/icon/index.ts";
import type { Status as StatusValue } from "../../primitives/status/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Status as StatusWords } from "../status/index.ts";
import { keyCard } from "./key-card.variants.ts";

/** Where a key stands: held and sealed, being revoked, never given, or taken back. */
export type KeyState = "sealed" | "revoking" | "missing" | "revoked";

/** The status each state reports, which its words and their mark say. */
const STATUS_OF: Record<KeyState, StatusValue> = {
  sealed: "success",
  revoking: "waiting",
  missing: "failure",
  revoked: "failure",
};

/** The state of the card around a part, which draws by it. */
const CardState = createContext<KeyState>("sealed");

export type RootProps = PartProps<"div"> & {
  /**
   * Where the key stands: `sealed`, `revoking`, `missing` or `revoked`.
   * @default 'sealed'
   */
  state?: KeyState;
};

/**
 * A key, such as a system's credential, as an object with a state, never with a character of the
 * key itself: its `Header`, with its name and its state in words, what is known of it in `Details`,
 * and what can be done with it in `Actions`.
 */
export function Root({ state = "sealed", ...rest }: RootProps): ReactElement {
  const part = usePart("div", keyCard({ state }).root(), rest, { "data-state": state });
  return <CardState value={state}>{part}</CardState>;
}

export type HeaderProps = PartProps<"div">;

/**
 * The card's head: the key's mark, a lock while it is held and a key while it is not, then its
 * `Name`, its `Masked` value and its `Status`.
 */
export function Header({ children, ...rest }: HeaderProps): ReactElement {
  const state = use(CardState);
  const held = state === "sealed" || state === "revoking";
  return usePart("div", keyCard({ state }).header(), rest, {
    children: (
      <>
        <span aria-hidden="true" className={keyCard({ state }).icon()}>
          {held ? <LockGlyph /> : <KeyGlyph />}
        </span>
        {children}
      </>
    ),
  });
}

export type NameProps = PartProps<"span">;

/** What the key is, such as "Mailer API key". */
export function Name(props: NameProps): ReactElement {
  return usePart("span", keyCard().name(), props);
}

export type StatusProps = PartProps<"span">;

/**
 * Where the key stands, in words, such as "Sealed" or "No key", after the mark of its state: a tick
 * while sealed, a clock while revoking, a cross while missing or revoked.
 */
export function Status({ className, ...rest }: StatusProps): ReactElement {
  const state = use(CardState);
  return (
    <StatusWords.Root
      {...rest}
      status={STATUS_OF[state]}
      className={keyCard().status({ className })}
    />
  );
}

export type MaskedProps = Omit<PartProps<"span">, "children"> & {
  /**
   * What a screen reader says for the dots, which stand for a key that cannot be shown.
   * @default 'Sealed: it cannot be shown'
   */
  label?: string;
};

/** Dots in place of the key, which is never shown, not even to whoever gave it. */
export function Masked({
  label = "Sealed: it cannot be shown",
  ...rest
}: MaskedProps): ReactElement {
  return usePart("span", keyCard().masked(), rest, {
    children: (
      <>
        <span aria-hidden="true">●●●● ●●●● ●●●●</span>
        <Hidden>{label}</Hidden>
      </>
    ),
  });
}

export type DetailsProps = PartProps<"div">;

/** What is known of the key: who gave it and when, when it was last used. */
export function Details(props: DetailsProps): ReactElement {
  return usePart("div", keyCard().details(), props);
}

export type ActionsProps = PartProps<"div">;

/** What can be done with the key, such as replacing or revoking it: its buttons. */
export function Actions(props: ActionsProps): ReactElement {
  return usePart("div", keyCard().actions(), props);
}
