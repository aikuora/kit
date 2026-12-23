import type { PreviewOptions } from "@aikuora/sites/docs";
import type { TokenOverrides } from "@aikuora/ui";

/**
 * The sixteen accents of the website prototype's accent switch, which the documentation offers to
 * try on a component. They are the documentation's own: `@aikuora/ui` ships none of them as a preset.
 */
export interface Accent {
  id: string;
  name: string;
  value: string;
  /** The ink drawn on the accent: the theme's near black, or white. */
  ink: "near-black" | "white";
}

export const ACCENTS: readonly Accent[] = [
  { id: "signal", name: "Signal orange", value: "oklch(0.68 0.21 40)", ink: "near-black" },
  { id: "vermilion", name: "Vermilion", value: "oklch(0.63 0.22 30)", ink: "near-black" },
  { id: "amber", name: "Amber", value: "oklch(0.80 0.16 75)", ink: "near-black" },
  { id: "yellow", name: "Industrial yellow", value: "oklch(0.88 0.17 95)", ink: "near-black" },
  { id: "cobalt", name: "Cobalt blue", value: "oklch(0.56 0.20 262)", ink: "white" },
  { id: "cyan", name: "Technical cyan", value: "oklch(0.80 0.12 205)", ink: "near-black" },
  { id: "mono", name: "Monochrome", value: "oklch(0.93 0.004 264.5)", ink: "near-black" },
  { id: "ochre", name: "Ochre", value: "oklch(0.78 0.096 85)", ink: "near-black" },
  { id: "brass", name: "Brass / sand", value: "oklch(0.77 0.064 80)", ink: "near-black" },
  { id: "sage", name: "Sage", value: "oklch(0.765 0.056 150)", ink: "near-black" },
  { id: "moss", name: "Moss / olive", value: "oklch(0.65 0.08 120)", ink: "white" },
  { id: "clay", name: "Clay", value: "oklch(0.665 0.088 45)", ink: "white" },
  { id: "oxide", name: "Oxide red", value: "oklch(0.62 0.104 30)", ink: "white" },
  { id: "slate", name: "Slate blue", value: "oklch(0.655 0.056 240)", ink: "white" },
  { id: "teal", name: "Muted teal", value: "oklch(0.76 0.056 195)", ink: "near-black" },
  { id: "lime", name: "Acid lime", value: "oklch(0.88 0.128 115)", ink: "near-black" },
];

/** The tokens an accent sets: its color, and the ink drawn on it. */
function tokensOf(accent: Accent): TokenOverrides {
  const ink = accent.ink === "white" ? "oklch(1 0 0)" : "var(--ui-near-black)";
  return { "--ui-accent": accent.value, "--ui-on-accent": ink };
}

/** What the header's selector offers every example: the two themes, and each accent or the theme's own. */
export const PREVIEW: PreviewOptions = {
  themes: [
    { value: "neutral", label: "Neutral" },
    { value: "aikuora", label: "Aikuora" },
  ],
  accents: [
    { value: "", label: "Theme's own", tokens: {} },
    ...ACCENTS.map((accent) => ({
      value: accent.id,
      label: accent.name,
      tokens: tokensOf(accent),
    })),
  ],
};
