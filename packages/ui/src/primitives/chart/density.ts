/**
 * How much room a chart with a plot takes: `comfortable`, a taller plot whose value axis takes
 * fewer lines further apart, for a page with room; or `compact`, a short plot with closer lines,
 * for a small place such as a card or a panel's side.
 */
export type ChartDensity = "comfortable" | "compact";

/** The density a chart takes when none is set. */
export const DEFAULT_DENSITY: ChartDensity = "comfortable";

/**
 * What each density sets for a chart over a value axis: the height of its box, 224 or 128 px, and
 * about how many steps its value axis is named at, three or four, as d3 rounds them. Each class
 * is written whole, since Tailwind finds only the classes written in the source.
 */
export const DENSITY: Readonly<Record<ChartDensity, { height: string; ticks: number }>> = {
  comfortable: { height: "ak:h-56", ticks: 3 },
  compact: { height: "ak:h-32", ticks: 4 },
};
