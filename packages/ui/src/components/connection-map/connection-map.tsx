import { useRender } from "@base-ui/react/use-render";
import { useMemo, useRef } from "react";
import type { ReactElement, ReactNode } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { ClockGlyph, KeyGlyph } from "../../primitives/icon/index.ts";
import type { Status as StatusValue } from "../../primitives/status/index.ts";
import { cn } from "../../utils/cn.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Status } from "../status/index.ts";
import { chip, map, node } from "./connection-map.variants.ts";
import { Line } from "./line.tsx";
import type { ConnectionState } from "./line.tsx";
import { useGeometry, useMotion } from "./use-map.ts";
import type { Geometry, MapNodes } from "./use-map.ts";

export type { ConnectionState };

/** A node of the map: its tile, its name and what it does. */
export interface MapNode {
  name: ReactNode;
  caption?: ReactNode;
  /** What stands for it: a small `Tile`. */
  tile: ReactNode;
}

/** A target: a node with the state of the line that reaches it. */
export interface MapTarget extends MapNode {
  id: string;
  /** What its line carries: `live`, `waiting` for a person, `blocked`, `pending` or `off`. */
  state: ConnectionState;
  /** The state in words, beside its mark: "Live", "No key". */
  stateLabel: ReactNode;
  /** A figure or a word on its line, such as "137 today"; a screen reader hears it with the target. */
  onLine?: ReactNode;
  /** Where the target leads, such as its own page: it is then a link. */
  href?: string;
  /**
   * Draws the target's link as another element, such as a router's own link, which keeps the visit
   * in the page; the target is then a link even with no `href`.
   */
  render?: useRender.RenderProp;
  /** Ringed in the accent, as the one the page is about. */
  focus?: boolean;
}

const STATUS: Record<ConnectionState, StatusValue> = {
  live: "success",
  waiting: "waiting",
  blocked: "failure",
  pending: "waiting",
  off: "neutral",
};

const CHIP_GLYPH: Partial<Record<ConnectionState, ReactNode>> = {
  blocked: <KeyGlyph className="ak:size-3" />,
  waiting: <ClockGlyph className="ak:size-3" />,
};

const slots = map();

function Words({
  name,
  caption,
  truncate = false,
}: Pick<MapNode, "name" | "caption"> & { truncate?: boolean }) {
  return (
    <span className={slots.words()}>
      <span className={slots.name()}>{name}</span>
      {caption === undefined ? null : (
        <span className={cn(slots.caption(), truncate && "ak:truncate")}>{caption}</span>
      )}
    </span>
  );
}

function Target({ target, nodes, index }: { target: MapTarget; nodes: MapNodes; index: number }) {
  const link = target.href !== undefined || target.render !== undefined;
  const drawn = useRender({
    defaultTagName: link ? "a" : "div",
    render: target.render,
    ref: (element: HTMLElement | null) => {
      nodes.targets.current[index] = element;
    },
    props: {
      href: target.href,
      className: node({
        kind: "target",
        pending: target.state === "pending",
        focus: target.focus === true,
        link,
      }),
      children: (
        <>
          {target.tile}
          <Words name={target.name} caption={target.caption} truncate />
          <Status.Root status={STATUS[target.state]} className={slots.state()}>
            {target.stateLabel}
          </Status.Root>
          {target.onLine === undefined ? null : <Hidden>{target.onLine}</Hidden>}
        </>
      ),
    },
  });
  return (
    <li className={slots.target()} style={{ ["--map-row" as string]: index + 1 }}>
      {drawn}
    </li>
  );
}

function Drawing({ geometry, targets }: { geometry: Geometry; targets: readonly MapTarget[] }) {
  const moving = useMotion();
  const live = targets.some((target) => target.state === "live");
  return (
    <>
      <svg
        aria-hidden="true"
        className={slots.lines()}
        width={geometry.width}
        height={geometry.height}
      >
        <Line d={geometry.paths.lead} state={live ? "live" : "pending"} lead moving={moving} />
        {geometry.paths.branches.map((d, index) => (
          <Line
            key={targets[index]?.id ?? index}
            d={d}
            state={targets[index]?.state ?? "off"}
            moving={moving}
          />
        ))}
      </svg>
      {geometry.narrow
        ? null
        : targets.map((target, index) => {
            const at = geometry.paths.labels[index];
            return target.onLine === undefined || at === undefined ? null : (
              <span
                key={target.id}
                aria-hidden="true"
                className={chip({ state: target.state })}
                style={{ left: at[0], top: at[1] }}
              >
                {CHIP_GLYPH[target.state]}
                {target.onLine}
              </span>
            );
          })}
    </>
  );
}

export type RootProps = Omit<PartProps<"figure">, "children"> & {
  /** The map's name, which a screen reader says before its nodes. */
  label: string;
  /** Where every line starts, such as an app. */
  source: MapNode;
  /** What every line passes through, in the middle. */
  hub: MapNode;
  /** What the lines reach, each with its state. */
  targets: readonly MapTarget[];
  /** Under the map, what each kind of line means, in the builder's words. */
  legend?: readonly { state: ConnectionState; label: ReactNode }[];
};

/**
 * Where something reaches, as a map: a source on one side, the hub every line passes through in
 * the middle, and each target on the other, each line drawn by its state. A live line carries
 * moving traffic, still for whoever asks for less motion; a waiting one is dashed in the waiting
 * ink; a blocked one dotted in the failure's ink. Across when it has room, top to bottom as a tree
 * under 720 pixels of its own width. A screen reader reads its nodes as a list, each target with
 * its state and the figure on its line; the lines themselves are drawn only.
 */
export function Root({ label, source, hub, targets, legend, ...rest }: RootProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const sourceNode = useRef<HTMLDivElement>(null);
  const hubNode = useRef<HTMLDivElement>(null);
  const targetNodes = useRef<(HTMLElement | null)[]>([]);
  const nodes = useMemo(
    () => ({ box, source: sourceNode, hub: hubNode, targets: targetNodes }),
    [],
  );
  const geometry = useGeometry(nodes, targets.length);
  return usePart("figure", slots.root(), rest, {
    "aria-label": label,
    children: (
      <>
        <div ref={box} className={slots.stage()}>
          {geometry === null ? null : <Drawing geometry={geometry} targets={targets} />}
          <ul
            className={slots.nodes()}
            style={{ gridTemplateRows: `repeat(${targets.length}, auto)` }}
          >
            <li className={slots.source()}>
              <div ref={sourceNode} className={node({ kind: "source" })}>
                {source.tile}
                <Words name={source.name} caption={source.caption} />
              </div>
            </li>
            <li className={slots.hub()}>
              <div ref={hubNode} className={node({ kind: "hub" })}>
                {hub.tile}
                <Words name={hub.name} caption={hub.caption} />
              </div>
            </li>
            {targets.map((target, index) => (
              <Target key={target.id} target={target} nodes={nodes} index={index} />
            ))}
          </ul>
        </div>
        {legend === undefined ? null : <Legend items={legend} />}
      </>
    ),
  });
}

function Legend({ items }: { items: NonNullable<RootProps["legend"]> }) {
  return (
    <ul className={slots.legend()}>
      {items.map((item) => (
        <li key={item.state} className={slots.key()}>
          <svg width="28" height="8" aria-hidden="true" className="ak:overflow-visible">
            <Line d="M 1 4 L 27 4" state={item.state} moving={false} />
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
