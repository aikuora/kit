import { Button, Surface, Text, Theme } from "@aikuora/ui";

export function ThemeAndMode() {
  return (
    <Theme name="aikuora">
      <Surface>
        <Text>This surface draws in Aikuora's theme, in the mode of the page.</Text>
        <Theme name="neutral">
          <Surface>
            <Text>A nested Theme overrides the one around it: neutral, in the same mode.</Text>
          </Surface>
        </Theme>
      </Surface>
    </Theme>
  );
}

export function OverriddenTokens() {
  return (
    <Theme
      tokens={{
        "--ui-accent": "oklch(0.5 0.1 150)",
        "--ui-on-accent": "oklch(1 0 0)",
        "--ui-radius-sm": "999px",
      }}
    >
      <Button.Root variant="primary">Approve the change</Button.Root>
    </Theme>
  );
}
