import type { ThemeMode } from "../theme/index.ts";

/** Every theme in every mode: each is one a builder can set, and every one must pass what is tested. */
export const THEME_MODES: readonly { label: string; name: string; mode: ThemeMode }[] = [
  { label: "neutral, light", name: "neutral", mode: "light" },
  { label: "neutral, dark", name: "neutral", mode: "dark" },
  { label: "aikuora, light", name: "aikuora", mode: "light" },
  { label: "aikuora, dark", name: "aikuora", mode: "dark" },
];
