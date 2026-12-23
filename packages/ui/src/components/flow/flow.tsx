import { Children } from "react";
import type { CSSProperties, ReactElement, ReactNode } from "react";

import { ArrowRightGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { flow } from "./flow.variants.ts";

const slots = flow();

/** The columns across: the first stop's, then a crossing's and a stop's for each stop after it. */
function columnsFor(stops: number): string {
  return ["minmax(0,1fr)", ...Array.from({ length: stops - 1 }, () => "auto minmax(0,1fr)")].join(
    " ",
  );
}

export type RootProps = PartProps<"div">;

/**
 * The way something travels through a few stops, such as a request from an app, through a
 * gateway, to the system it reaches: an ordered list of `Stop`s, each with what crosses to it from
 * the one before. It reads across when its room allows, and down when it does not.
 */
export function Root({ children, style, ...rest }: RootProps): ReactElement {
  const columns = { "--flow-columns": columnsFor(Children.count(children)) } as CSSProperties;
  return usePart(
    "div",
    slots.root(),
    { ...rest, style: { ...columns, ...style } },
    { children: <ol className={slots.list()}>{children}</ol> },
  );
}

export type StopProps = PartProps<"li"> & {
  /** What crosses to this stop from the one before, in a few words, such as "Asks". */
  crossing?: ReactNode;
};

/**
 * One stop: what stands for it, such as a `Tile`, its `Name` and its `Caption`. A screen reader says
 * what crosses to it first, then the stop.
 */
export function Stop({ crossing, children, ...rest }: StopProps): ReactElement {
  return usePart("li", slots.stop(), rest, {
    children: (
      <>
        {crossing === undefined ? null : (
          <span className={slots.crossing()}>
            <span aria-hidden="true" className={slots.line()} />
            <ArrowRightGlyph className={slots.arrow()} />
            <span className={slots.words()}>{crossing}</span>
          </span>
        )}
        <span className={slots.point()}>{children}</span>
      </>
    ),
  });
}

export type NameProps = PartProps<"span">;

/** What the stop is. */
export function Name(props: NameProps): ReactElement {
  return usePart("span", slots.name(), props);
}

export type CaptionProps = PartProps<"span">;

/** What the stop does with what crosses it, under its name. */
export function Caption(props: CaptionProps): ReactElement {
  return usePart("span", slots.caption(), props);
}
