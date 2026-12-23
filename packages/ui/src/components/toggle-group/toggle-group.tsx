import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { useState } from "react";
import type { ReactElement } from "react";

import { cn } from "../../utils/cn.ts";
import { option, root } from "./toggle-group.variants.ts";

/** One option of a toggle group: the value it hands back, and the text that names it. */
export interface ToggleOption {
  value: string;
  label: string;
}

export interface RootProps {
  /** The group's name, so whoever does not see the screen knows what they choose. */
  label: string;
  /** The options, in order. */
  options: readonly ToggleOption[];
  /** The `value` of the option chosen, kept by whoever places the group. */
  value?: string | undefined;
  /** The `value` of the option chosen at first, when the group keeps its own; the first unset. */
  defaultValue?: string | undefined;
  /** Called with the `value` of the option a person chooses. */
  onValueChange?: ((value: string) => void) | undefined;
  className?: string | undefined;
}

/**
 * A choice of one among a few options, kept as a value, such as the measure a comparison shows: a
 * group with the role `group`, named by its label, of toggle buttons in one segmented track, the
 * chosen one `aria-pressed` and lit as a chosen tab is. The arrows move between them, from the last
 * back to the first, and Tab enters and leaves the group once; Enter or Space chooses the one
 * focused. One option is always chosen: pressing the chosen one again keeps it, since the group
 * holds a value and not a set of switches.
 *
 * Decision: toggle buttons and not a radio group, as Base UI builds them, because what is chosen
 * applies at once and moving the focus with the arrows only moves it, so a person can pass over the
 * options without changing what the screen shows at each step.
 */
export function Root({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  className,
}: RootProps): ReactElement {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value);
  const chosen = value ?? own;
  return (
    <BaseToggleGroup
      aria-label={label}
      value={chosen === undefined ? [] : [chosen]}
      // Pressing the chosen option again hands back no value, which keeps it chosen.
      onValueChange={(next: string[]) => {
        const picked = next[0];
        if (picked === undefined) {
          return;
        }
        setOwn(picked);
        onValueChange?.(picked);
      }}
      className={cn(root(), className)}
    >
      {options.map((each) => (
        <Toggle key={each.value} value={each.value} className={option()}>
          {each.label}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}
