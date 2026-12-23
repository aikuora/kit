import { useRef } from "react";
import type { ReactElement } from "react";

import { ChartFigure, useChartBox } from "../../primitives/chart/index.ts";
import type { ChartPart } from "../../primitives/chart/index.ts";
import { useLocale } from "../../locale/index.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { funnelChart } from "./funnel-chart.variants.ts";

/**
 * The steps of a funnel, two to eight, in their order.
 *
 * Decision: two at least, since one step narrows to nothing; eight at most, since past eight its
 * bars are too thin beside one another to tell apart.
 */
export type FunnelSteps =
  | readonly [ChartPart, ChartPart]
  | readonly [ChartPart, ChartPart, ChartPart]
  | readonly [ChartPart, ChartPart, ChartPart, ChartPart]
  | readonly [ChartPart, ChartPart, ChartPart, ChartPart, ChartPart]
  | readonly [ChartPart, ChartPart, ChartPart, ChartPart, ChartPart, ChartPart]
  | readonly [ChartPart, ChartPart, ChartPart, ChartPart, ChartPart, ChartPart, ChartPart]
  | readonly [
      ChartPart,
      ChartPart,
      ChartPart,
      ChartPart,
      ChartPart,
      ChartPart,
      ChartPart,
      ChartPart,
    ];

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** What the path is, which names the figure. */
  label: string;
  /** Two to eight steps, in order, each with its `key`, `label` and value. */
  steps: FunnelSteps;
  /** What the values are: a `count`, a `duration` in seconds, `bytes` or a `percent` from 0 to 1. */
  unit: QuantityUnit;
  /** The word of what the values count, such as "People", which heads them for a screen reader. */
  measure: string;
};

/** The radius of a bar's corners, in pixels. */
const CORNER = 2;

// A step's name, its bar measured to draw its share in real pixels, and its value.
function Row({ label, share, said }: { label: string; share: number; said: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const { width, height } = useChartBox(holder);
  const slots = funnelChart();
  return (
    <>
      <span className={slots.name()}>{label}</span>
      <div ref={holder} className={slots.holder()}>
        <svg width={width} height={height} className={slots.drawing()}>
          {share === 0 ? null : (
            <rect
              width={Math.min(1, share) * width}
              height={height}
              rx={CORNER}
              className={slots.bar()}
            />
          )}
        </svg>
      </div>
      <span className={slots.value()}>{said}</span>
    </>
  );
}

/**
 * How many go on at each step of a path, such as those who signed up and then came back: a row per
 * step, its name muted, a bar as long as its share of the first step, and its value at the end. It
 * is a figure named by its label, and a screen reader reads its values as a table.
 *
 * Decision: every bar is the first chart color, since a funnel is one series and each series has a
 * color of its own: a color per step would say the steps are series apart, and the bar's length
 * already says its value.
 */
export function Root({ steps, unit, measure, ...rest }: RootProps): ReactElement {
  const { language } = useLocale();
  const slots = funnelChart();
  const first = Math.max(0, steps[0].value);
  const say = (value: number) => quantityText({ value, unit }, language);
  return (
    <ChartFigure
      {...rest}
      columns={[measure]}
      rows={steps.map((each) => ({ label: each.label, cells: [say(each.value)] }))}
    >
      <div className={slots.rows()}>
        {steps.map((each) => (
          <Row
            key={each.key}
            label={each.label}
            share={first === 0 ? 0 : Math.max(0, each.value) / first}
            said={say(each.value)}
          />
        ))}
      </div>
    </ChartFigure>
  );
}
