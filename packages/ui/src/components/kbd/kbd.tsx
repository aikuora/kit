import type { ReactElement, ReactNode } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { ControlGlyph, ReturnGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { group, hint, kbd } from "./kbd.variants.ts";

/** What a screen reader says for the keys whose caps show a symbol. */
const SPOKEN: Partial<Record<string, string>> = {
  "⌘": "Command",
  "⌥": "Option",
  "⇧": "Shift",
  "⌃": "Control",
  "↵": "Enter",
  "⏎": "Enter",
  "↑": "Up arrow",
  "↓": "Down arrow",
  "←": "Left arrow",
  "→": "Right arrow",
  "⌫": "Backspace",
  "⇥": "Tab",
  "⎋": "Escape",
  esc: "Escape",
};

/** A drawn sign, as large as the character it stands for, and no line of text around it. */
const SIGN = "ak:block ak:size-[1em]";

/** The signs whose character a font sets off the middle of the line, drawn instead. */
const DRAWN: Partial<Record<string, ReactElement>> = {
  "↵": <ReturnGlyph className={SIGN} />,
  "⏎": <ReturnGlyph className={SIGN} />,
  "⌃": <ControlGlyph className={SIGN} />,
};

export type RootProps = PartProps<"kbd"> & {
  /**
   * The cap's size: `sm` beside small text, such as a control's or a footer's, `md` in a paragraph.
   * @default 'md'
   */
  size?: "sm" | "md";
  /**
   * What a screen reader says for the key. A symbol the component knows, such as ⌘, ↵ or ↑, is
   * spoken by its name without it; set it for any other symbol.
   */
  label?: string;
};

/** A cap that shows one sign that is no letter, digit or word, drawn at the text's own size. */
const SYMBOL = /^[^\p{L}\p{N}\s]$/u;

/** A word made only of letters with no ascender nor descender. */
const SHORT = /^[acemnorsuvwxz]+$/;

/** The words a key is read as, when its cap shows something else; none when it reads as it shows. */
function spokenOf(children: ReactNode, label: string | undefined): string | undefined {
  return label ?? (typeof children === "string" ? SPOKEN[children] : undefined);
}

/**
 * One key, drawn as a cap: a `<kbd>`. A cap that shows a symbol is read by the key's name, so ↵ is
 * "Enter" and ⌘ is "Command".
 */
export function Root({ label, size, children, ...rest }: RootProps): ReactElement {
  const cap = typeof children === "string" ? children : "";
  const look = kbd({ size, short: SHORT.test(cap) });
  const spoken = spokenOf(children, label);
  return usePart("kbd", look.root(), rest, {
    children:
      spoken === undefined ? (
        children
      ) : (
        <>
          <span aria-hidden="true" className={SYMBOL.test(cap) ? look.symbol() : undefined}>
            {DRAWN[cap] ?? children}
          </span>
          <Hidden>{spoken}</Hidden>
        </>
      ),
  });
}

export type GroupProps = PartProps<"kbd">;

/**
 * Keys pressed together, such as ⌘ K: a `<kbd>` holding a `Root` for each key, as HTML writes a
 * combination.
 */
export function Group(props: GroupProps): ReactElement {
  return usePart("kbd", group(), props);
}

export type HintProps = PartProps<"span">;

/**
 * Keys and what they do, on one line, such as "↵ to open": a `Root` for each key, then the words.
 * Every hint keeps the same distance between them.
 */
export function Hint(props: HintProps): ReactElement {
  return usePart("span", hint(), props);
}
