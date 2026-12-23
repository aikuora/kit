import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { SpinnerGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { working } from "./working.variants.ts";

export type RootProps = Omit<PartProps<"p">, "children"> & {
  /**
   * What is under way, in words after the turning ring.
   * @default 'Working on it…'
   */
  children?: string;
};

/**
 * A sign that something is under way, such as an agent preparing its answer: a turning ring, still
 * for whoever asks for less motion, and its words. A screen reader is told the words once the sign
 * is in the page, through a live region of its own, since a region drawn with its words already in
 * it is announced by some screen readers and not by others.
 */
export function Root({ children = "Working on it…", ...rest }: RootProps): ReactElement {
  const [told, setTold] = useState(false);
  useEffect(() => setTold(true), []);
  return usePart("p", working(), rest, {
    children: (
      <>
        <SpinnerGlyph />
        <span aria-hidden="true">{children}</span>
        <Hidden role="status">{told ? children : ""}</Hidden>
      </>
    ),
  });
}
