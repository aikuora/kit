import { Meter as BaseMeter } from "@base-ui/react/meter";
import type { ReactElement } from "react";

import { useLocale } from "../../locale/index.ts";
import { track } from "../../primitives/track/index.ts";
import { cn } from "../../utils/cn.ts";
import { quantityText } from "../../utils/quantity.ts";
import { meter } from "./meter.variants.ts";

export type RootProps = Omit<
  BaseMeter.Root.Props,
  | "children"
  | "className"
  | "value"
  | "max"
  | "min"
  | "getAriaValueText"
  | "aria-valuetext"
  | "format"
  | "locale"
> & {
  /** What the meter measures, which it shows and which names it for a screen reader. */
  label: string;
  /** How much is used. */
  value: number;
  /** The limit, in the same unit as `value`. */
  max: number;
  /**
   * How the amounts read, such as "164 of 300 emails", which a screen reader says instead of the
   * share.
   */
  valueText?: string | undefined;
  className?: string | undefined;
};

/**
 * How much of a limit is used, such as the tokens a quota spent this month: a `meter` with its
 * label, and at its end the share used as a percent, in the person's language, over a thin sunken
 * track with a bar as long as that share. Past its limit the bar stays full and the percent goes
 * on, as "112 %", which a screen reader reads too. A limit of zero is empty while nothing is used of
 * it and full, at "100 %", once anything is. It draws no state by its color: nearing the limit is
 * said by whoever places it, with its icon and its words.
 */
export function Root({
  label,
  value,
  max,
  valueText,
  className,
  ...rest
}: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = meter();
  const bars = track();
  const share = max === 0 ? (value > 0 ? 1 : 0) : value / max;
  const used = quantityText({ value: share, unit: "percent" }, language);
  return (
    <BaseMeter.Root
      {...rest}
      value={value}
      max={max}
      getAriaValueText={() => valueText ?? used}
      className={cn(slots.root(), className)}
    >
      <span className={slots.head()}>
        <BaseMeter.Label className={slots.label()}>{label}</BaseMeter.Label>
        <span aria-hidden="true" className={slots.share()}>
          {used}
        </span>
      </span>
      <BaseMeter.Track className={cn(bars.track(), slots.track())}>
        <BaseMeter.Indicator className={bars.bar()} />
      </BaseMeter.Track>
    </BaseMeter.Root>
  );
}
