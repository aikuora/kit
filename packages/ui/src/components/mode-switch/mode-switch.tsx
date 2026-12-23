import { useRef } from "react";
import type { KeyboardEvent, ReactElement } from "react";

import { MoonGlyph, SunGlyph } from "../../primitives/icon/index.ts";
import type { ThemeMode } from "../../theme/index.ts";
import { cn } from "../../utils/cn.ts";
import { option, root } from "./mode-switch.variants.ts";

export interface RootProps {
  /** The mode shown as chosen. */
  mode: ThemeMode;
  /** Called with the mode a person chooses, by a click or the arrow keys. */
  onModeChange: (mode: ThemeMode) => void;
  /**
   * The group's name for a screen reader.
   * @default 'Mode'
   */
  "aria-label"?: string;
  className?: string;
}

const MODES = [
  { mode: "dark", label: "Dark", Glyph: MoonGlyph },
  { mode: "light", label: "Light", Glyph: SunGlyph },
] as const;

/** The arrow keys move the choice, as in any group of radio buttons. */
const STEPS: Partial<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * The choice of the mode, dark or light: a moon and a sun in one small group, the chosen one lit. It
 * is a group of two radio buttons, reached with Tab and moved with the arrow keys.
 */
export function Root({
  mode,
  onModeChange,
  "aria-label": label = "Mode",
  className,
}: RootProps): ReactElement {
  const group = useRef<HTMLDivElement>(null);
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEPS[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const index = MODES.findIndex((item) => item.mode === mode);
    const next = (index + step + MODES.length) % MODES.length;
    onModeChange(MODES[next]?.mode ?? mode);
    group.current?.querySelectorAll<HTMLElement>("[role='radio']")[next]?.focus();
  };
  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      className={cn(root(), className)}
      onKeyDown={move}
    >
      {MODES.map(({ mode: item, label: name, Glyph }) => (
        <button
          key={item}
          type="button"
          role="radio"
          aria-checked={mode === item}
          aria-label={name}
          title={`${name} mode`}
          tabIndex={mode === item ? 0 : -1}
          className={option()}
          onClick={() => onModeChange(item)}
        >
          <Glyph />
        </button>
      ))}
    </div>
  );
}
