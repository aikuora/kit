import { createContext, use } from "react";
import type { ReactElement, ReactNode } from "react";

import { grounded } from "../primitives/lift/index.ts";
import { usePart } from "../utils/part.ts";
import type { PartProps } from "../utils/part.ts";
import type { TokenOverrides } from "./tokens.ts";

export type ThemeMode = "dark" | "light";

interface ThemeState {
  name?: string | undefined;
  mode?: ThemeMode | undefined;
  /** The nearest `Theme`'s own overrides: a theme declares every token, so no outer one reaches. */
  tokens?: TokenOverrides | undefined;
}

/** What the nearest `Theme` around says, so a nested one changes only what it names. */
const ThemeContext = createContext<ThemeState>({});

export type ThemeProps = PartProps<"div"> & {
  /** The theme: `aikuora`, or the name of one the builder declares. Unset, the one around it. */
  name?: string;
  /** The mode: `dark` or `light`. Unset, the one around it, or the theme's own default. */
  mode?: ThemeMode;
  /** Values for the theme's custom properties, for this subtree only. */
  tokens?: TokenOverrides;
  children?: ReactNode;
};

/** The theme a `Theme` names when none was named around it, so its own tokens are declared there. */
const DEFAULT_THEME = "neutral";

const THEME_CLASSES = `ak:bg-bg ak:text-ink ak:font-ui ${grounded}`;

/**
 * Sets the theme and the mode of its subtree, and draws on that theme's ground. Each can be set
 * apart from the other, and any token can be overridden for the subtree alone.
 */
export function Theme({ name, mode, tokens, style, ...rest }: ThemeProps): ReactElement {
  const outer = use(ThemeContext);
  const current: ThemeState = {
    name: name ?? outer.name ?? DEFAULT_THEME,
    mode: mode ?? outer.mode,
    tokens,
  };
  const element = usePart(
    "div",
    THEME_CLASSES,
    { ...rest, style: { ...tokens, ...style } },
    { "data-ui-theme": current.name, "data-ui-mode": current.mode },
  );
  return <ThemeContext value={current}>{element}</ThemeContext>;
}

/**
 * What a popup draws in when it leaves its place in the page for the end of the document: the theme,
 * the mode and the overrides of the `Theme` around the part that opened it, on no box of its own.
 */
export function ThemeAround({ children }: { children?: ReactNode }): ReactElement {
  const { name, mode, tokens } = use(ThemeContext);
  return (
    <Theme name={name} mode={mode} tokens={tokens} className="ak:contents">
      {children}
    </Theme>
  );
}
