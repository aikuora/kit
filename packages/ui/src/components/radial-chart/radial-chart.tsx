import type { ReactElement } from "react";

import { CHART, Drawing, ringShare } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { radialChart } from "./radial-chart.variants.ts";

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What is measured, which names the figure. */
  label: string;
  /** How much is done. */
  value: number;
  /** The whole it is done of. */
  total: number;
  /** What `value` and `total` are: a `count`, a `duration` in seconds, `bytes` or a `percent`. */
  unit: QuantityUnit;
};

/**
 * How much of a whole is done, such as the runs of a goal: a sunken ring with the share of `value`
 * in `total` drawn over it in the first chart color, clockwise from the top, and in its middle the
 * share as the figure and `value / total` under it. Past its total the ring is whole and the figure
 * says the share it reached, such as 112 %. It is a figure named by its label, whose middle a
 * screen reader reads.
 */
export function Root({ label, value, total, unit, ...rest }: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = radialChart();
  const share = total > 0 ? Math.max(0, value) / total : 0;
  return usePart("figure", slots.root(), rest, {
    "aria-label": label,
    children: (
      <>
        <Drawing holder={slots.holder()} drawing={slots.drawing()} centered>
          {({ radius }) => (
            <>
              <path
                d={ringShare(1, radius, Math.max(0, radius - CHART.ring))}
                className={slots.track()}
              />
              <path
                d={ringShare(share, radius, Math.max(0, radius - CHART.ring))}
                className={slots.share()}
              />
            </>
          )}
        </Drawing>
        <figcaption className={slots.caption()}>
          <span className={slots.figure()}>
            {quantityText({ value: share, unit: "percent" }, language)}
          </span>{" "}
          <span className={slots.detail()}>
            {quantityText({ value, unit }, language)} /{" "}
            {quantityText({ value: total, unit }, language)}
          </span>
        </figcaption>
      </>
    ),
  });
}
