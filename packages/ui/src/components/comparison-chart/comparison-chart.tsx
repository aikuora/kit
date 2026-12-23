import { useState } from "react";
import type { ReactElement } from "react";

import { useLocale } from "../../locale/index.ts";
import { DEFAULT_DENSITY } from "../../primitives/chart/index.ts";
import type { ChartDensity } from "../../primitives/chart/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { quantityText } from "../../utils/quantity.ts";
import type { QuantityUnit } from "../../utils/quantity.ts";
import { ToggleGroup } from "../toggle-group/index.ts";
import { comparisonChart } from "./comparison-chart.variants.ts";

/** What is compared: its `key` and its `label` as the person reads it. */
export interface ComparedItem {
  key: string;
  label: string;
}

/**
 * A measure the items are compared by: its `key`, its `label`, the `unit` of its values, whether
 * `more` or `less` is `better`, and the value of each item by its key.
 */
export interface ComparisonMetric {
  key: string;
  label: string;
  unit: QuantityUnit;
  better: "more" | "less";
  values: Readonly<Record<string, number>>;
}

/**
 * The words a comparison draws besides its data, in its reader's language: `metric`, the name of
 * the choice of a measure, and what is said under the bars when `more` or `less` is better.
 */
export interface ComparisonWords {
  metric: string;
  more: string;
  less: string;
}

export type RootProps = Omit<PartProps<"div">, "children" | "onSelect"> & {
  /** What is compared, which names the group. */
  label: string;
  /** The items, in order. */
  items: readonly ComparedItem[];
  /** The measures, the first shown unless one is chosen. */
  metrics: readonly ComparisonMetric[];
  /** The words it draws besides its data. */
  words: ComparisonWords;
  /** The `key` of the measure shown, kept by whoever places the chart. */
  metric?: string | undefined;
  /** The `key` of the measure shown at first, when the chart keeps its own. */
  defaultMetric?: string | undefined;
  /** Called with the `key` of the measure a person chooses. */
  onMetricChange?: ((metric: string) => void) | undefined;
  /** The `key` of the item picked. */
  selected?: string | undefined;
  /** Called with the `key` of the item a person picks; with it, each row is a button. */
  onSelect?: ((key: string) => void) | undefined;
  /**
   * `comfortable` draws each row 40 px high, 8 px apart, for a page with room; `compact` draws it
   * at a small control's height, 4 px apart, for a small place such as a card.
   * @default 'comfortable'
   */
  density?: ChartDensity | undefined;
};

interface RowProps {
  item: ComparedItem;
  value: number;
  highest: number;
  best: boolean;
  said: string;
  selected: string | undefined;
  onSelect: ((key: string) => void) | undefined;
  density: ChartDensity;
}

function Row({ item, value, highest, best, said, selected, onSelect, density }: RowProps) {
  const pickable = onSelect !== undefined;
  const picked = pickable && item.key === selected;
  const slots = comparisonChart({ pickable, picked, best, density });
  const content = (
    <>
      <span className={slots.name()}>{item.label}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 1"
        preserveAspectRatio="none"
        className={slots.drawing()}
      >
        <rect
          x={0}
          y={0}
          width={highest === 0 ? 0 : (Math.max(0, value) / highest) * 100}
          height={1}
        />
      </svg>
      <span className={slots.value()}>{said}</span>
    </>
  );
  return pickable ? (
    <button
      type="button"
      aria-pressed={item.key === selected}
      onClick={() => onSelect(item.key)}
      className={slots.row()}
    >
      {content}
    </button>
  ) : (
    <div className={slots.row()}>{content}</div>
  );
}

// A row per item, each by the measure shown, the best of it in the first chart color.
function Rows({
  items,
  shown,
  language,
  selected,
  onSelect,
  density,
}: Pick<RootProps, "items" | "selected" | "onSelect"> & {
  shown: ComparisonMetric | undefined;
  language: string;
  density: ChartDensity;
}) {
  const values = items.map((item) => shown?.values[item.key] ?? 0);
  const highest = Math.max(0, ...values);
  const best = shown?.better === "less" ? Math.min(...values) : Math.max(...values);
  return (
    <div className={comparisonChart({ density }).rows()}>
      {items.map((item, index) => (
        <Row
          key={item.key}
          item={item}
          value={values[index] ?? 0}
          highest={highest}
          best={values[index] === best}
          said={
            shown === undefined
              ? ""
              : quantityText({ value: values[index] ?? 0, unit: shown.unit }, language)
          }
          selected={selected}
          onSelect={onSelect}
          density={density}
        />
      ))}
    </div>
  );
}

/**
 * Some options set side by side by one measure at a time, such as frameworks by load time, size
 * and maturity, so the person picks one: a group named by its label, over it the choice of the
 * measure when there is more than one; then a row per item, its label, a bar as long as its share
 * of the highest and its value, the best of the measure in the first chart color and the others in
 * the dim line; and under it whether more or less is better. Its rows are as tall and as far apart
 * as its `density`. With `onSelect` each row is a button, pressed while its item is the one picked.
 */
export function Root(props: RootProps): ReactElement {
  const {
    label,
    items,
    metrics,
    words,
    metric,
    defaultMetric,
    onMetricChange,
    selected,
    onSelect,
    density = DEFAULT_DENSITY,
    ...rest
  } = props;
  const { language } = useLocale();
  const [own, setOwn] = useState(defaultMetric ?? metrics[0]?.key);
  const shown = metrics.find((each) => each.key === (metric ?? own)) ?? metrics[0];
  const slots = comparisonChart();
  const choose = (key: string) => {
    setOwn(key);
    onMetricChange?.(key);
  };
  return usePart("div", slots.root(), rest, {
    role: "group",
    "aria-label": label,
    children: (
      <>
        {metrics.length < 2 || shown === undefined ? null : (
          <ToggleGroup.Root
            label={words.metric}
            value={shown.key}
            onValueChange={choose}
            options={metrics.map((each) => ({ value: each.key, label: each.label }))}
          />
        )}
        <Rows
          items={items}
          shown={shown}
          language={language}
          selected={selected}
          onSelect={onSelect}
          density={density}
        />
        {shown === undefined ? null : (
          <p className={slots.note()}>{shown.better === "more" ? words.more : words.less}</p>
        )}
      </>
    ),
  });
}
