import { ModeSwitch, Theme } from "@aikuora/ui";
import type { ThemeMode } from "@aikuora/ui";
import { useState } from "react";

export function Mode() {
  const [mode, setMode] = useState<ThemeMode>("dark");
  return (
    <Theme
      mode={mode}
      className="flex flex-col items-center gap-ui-3 rounded-ui-lg border border-solid border-rule bg-bg p-ui-5"
    >
      <ModeSwitch.Root mode={mode} onModeChange={setMode} aria-label="The box's mode" />
      <p className="m-0 text-nav text-muted">This box is in the {mode} mode.</p>
    </Theme>
  );
}
