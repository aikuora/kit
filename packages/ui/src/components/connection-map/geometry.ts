/** Where an element lies inside the map, in pixels from the map's top left corner. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

/** The lines of the map: the lead from the source to the hub, then one branch per target. */
export interface Paths {
  lead: string;
  branches: readonly string[];
  /** Where each branch's words sit on it, when the map reads across. */
  labels: readonly (readonly [number, number])[];
}

/** Under this width of its own, the map reads top to bottom as a tree. */
export const NARROW_WIDTH = 720;

/** How far into a node's left edge the tree's trunk runs, and the radius of each branch's bend. */
const TRUNK_INSET = 22;
const BEND = 12;

/** How far along a branch its words sit: past its middle, where the branches have spread apart. */
const LABEL_AT = 0.7;

/** How much of the gap between hub and target each control point of a branch's curve reaches. */
const PULL = 0.55;

export function boxIn(element: Element, origin: DOMRect): Box {
  const rect = element.getBoundingClientRect();
  const left = rect.left - origin.left;
  const top = rect.top - origin.top;
  return {
    left,
    right: left + rect.width,
    top,
    bottom: top + rect.height,
    centerX: left + rect.width / 2,
    centerY: top + rect.height / 2,
  };
}

/** The map as a tree: one trunk down the left, and a rounded bend into each target. */
export function treePaths(source: Box, hub: Box, targets: readonly Box[]): Paths {
  const x = source.left + TRUNK_INSET;
  const branches = targets.map(
    (target) =>
      `M ${x} ${hub.bottom} L ${x} ${target.centerY - BEND} Q ${x} ${target.centerY} ${x + BEND} ${target.centerY} L ${target.left} ${target.centerY}`,
  );
  return {
    lead: `M ${x} ${source.bottom} L ${x} ${hub.top}`,
    branches,
    labels: targets.map((target) => [(x + target.left) / 2, target.centerY] as const),
  };
}

/** A point of the cubic curve from `start` to `end` whose control points pull along the x axis. */
function pointOnCurve(start: readonly [number, number], end: readonly [number, number], t: number) {
  const pull = (end[0] - start[0]) * PULL;
  const points = [start, [start[0] + pull, start[1]], [end[0] - pull, end[1]], end] as const;
  const u = 1 - t;
  const weights = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
  const at = (axis: 0 | 1) =>
    points.reduce((sum, point, index) => sum + point[axis] * (weights[index] ?? 0), 0);
  return [at(0), at(1)] as const;
}

/** The map across: a straight lead into the hub, then a curve fanning out to each target. */
export function fanPaths(source: Box, hub: Box, targets: readonly Box[]): Paths {
  const start = [hub.right, hub.centerY] as const;
  const branches = targets.map((target) => {
    const pull = (target.left - start[0]) * PULL;
    return `M ${start[0]} ${start[1]} C ${start[0] + pull} ${start[1]}, ${target.left - pull} ${target.centerY}, ${target.left} ${target.centerY}`;
  });
  return {
    lead: `M ${source.right} ${source.centerY} L ${hub.left} ${hub.centerY}`,
    branches,
    labels: targets.map((target) => pointOnCurve(start, [target.left, target.centerY], LABEL_AT)),
  };
}
