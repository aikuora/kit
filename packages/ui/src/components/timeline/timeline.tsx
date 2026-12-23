import type { ReactElement, ReactNode } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { group, heading, item, list, root, text } from "./timeline.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * What happened, as a log a person scans: moments on one rail, newest first, in `Group`s such as
 * days, or in one `List`.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type GroupProps = PartProps<"section">;

/** The moments of one period, such as a day: its `Heading`, then its `List`. */
export function Group(props: GroupProps): ReactElement {
  return usePart("section", group(), props);
}

export type HeadingProps = PartProps<"h3"> & {
  /** Quieter words after the heading, such as the day's date after "Today". */
  detail?: ReactNode;
};

/** The name of a group of moments. */
export function Heading({ detail, children, ...rest }: HeadingProps): ReactElement {
  const slots = heading();
  return usePart("h3", slots.root(), rest, {
    children: (
      <>
        {children}
        {detail === undefined ? null : <span className={slots.detail()}>{detail}</span>}
      </>
    ),
  });
}

export type ListProps = PartProps<"ol">;

/** The moments, in order, each an `Item`. */
export function List(props: ListProps): ReactElement {
  return usePart("ol", list(), props);
}

export type ItemProps = PartProps<"li"> &
  VariantProps<typeof item> & {
    /** When it happened, such as "09:51", or what it is, such as "v4". */
    time: ReactNode;
    /** The mark on the rail: a `Status.Mark`, or a small `Tile` of what it touched. */
    mark: ReactNode;
  };

/** One moment: its time, its mark on the rail, and what happened, in its `Text` and below it. */
export function Item({ time, mark, dense, raised, children, ...rest }: ItemProps): ReactElement {
  const slots = item({ dense, raised });
  return usePart("li", slots.root(), rest, {
    children: (
      <>
        <span className={slots.time()}>{time}</span>
        <span className={slots.track()}>
          <span aria-hidden="true" className={slots.rail()} />
          <span className={slots.mark()}>{mark}</span>
        </span>
        <div className={slots.body()}>{children}</div>
      </>
    ),
  });
}

export type TextProps = PartProps<"div"> & {
  /** What the moment touched, at the end of its line, such as a system's name. */
  aside?: ReactNode;
};

/** What happened, in one sentence. */
export function Text({ aside, children, ...rest }: TextProps): ReactElement {
  const slots = text();
  return usePart("div", slots.root(), rest, {
    children: (
      <>
        <p className={slots.words()}>{children}</p>
        {aside === undefined ? null : <span className={slots.aside()}>{aside}</span>}
      </>
    ),
  });
}
