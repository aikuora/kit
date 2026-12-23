import { Progress } from "@base-ui/react/progress";
import type { ReactElement } from "react";

import { useLocale } from "../../locale/index.ts";
import { track } from "../../primitives/track/index.ts";
import { quantityText } from "../../utils/quantity.ts";

export interface RootProps {
  /** What is going, such as the name of the file going up, which names the bar. */
  label: string;
  /** How much of it went, from 0 to 1. */
  value: number;
  /**
   * How that reads, such as "12 of 40 MB", which a screen reader says instead of the percent in the
   * person's language.
   */
  valueText?: string | undefined;
  className?: string | undefined;
}

/**
 * How much of something went: a `progressbar`, a thin sunken track with a bar as long as what went,
 * since it is data, the one thing that moves where it sits. It draws no text: whoever places it
 * shows what it measures beside it. It is never a live region, so its progress is never announced:
 * whoever places it announces what ends. Its percent is said in the language of the `Locale` around
 * it, and drawn outside one it throws.
 */
export function Root({ label, value, valueText, className }: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = track();
  const said = quantityText({ value, unit: "percent" }, language);
  return (
    <Progress.Root
      value={value * 100}
      aria-label={label}
      getAriaValueText={() => valueText ?? said}
      className={className}
    >
      <Progress.Track className={slots.track()}>
        <Progress.Indicator className={slots.bar()} />
      </Progress.Track>
    </Progress.Root>
  );
}
