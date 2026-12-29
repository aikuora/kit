import type { ThemeMode, TokenOverrides } from "@aikuora/ui";

import { PREVIEW } from "./accents.ts";

/** What a whole screen draws in. */
export interface Look {
  theme: string;
  mode: ThemeMode;
  tokens: TokenOverrides;
}

/** The look of a screen whose address asks for none, and of the page as it is served. */
export const AS_SERVED: Look = { theme: "aikuora", mode: "dark", tokens: {} };

/** The look an address asks for in its `theme`, `mode` and `accent`; what it does not know, it skips. */
export function lookOf(search: string): Look {
  const asked = new URLSearchParams(search);
  const theme = PREVIEW.themes.find(({ value }) => value === asked.get("theme"));
  const accent = PREVIEW.accents.find(({ value }) => value === asked.get("accent"));
  return {
    theme: theme?.value ?? AS_SERVED.theme,
    mode: asked.get("mode") === "light" ? "light" : AS_SERVED.mode,
    tokens: accent?.tokens ?? AS_SERVED.tokens,
  };
}
