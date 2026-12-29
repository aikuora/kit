import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { divider } from "./divider.variants.ts";

export type DividerProps = PartProps<"div">;

const slots = divider();

/**
 * A rule between two things, which a screen reader is told of. With `children`, such as "or", its
 * words are in its middle and are what a screen reader reads: a separator would hide them from it.
 */
export function Divider({ children, ...rest }: DividerProps): ReactElement {
  const words = children !== undefined && children !== null && children !== "";
  return usePart("div", words ? slots.root() : slots.line(), rest, {
    ...(words ? {} : { role: "separator" }),
    children: words ? (
      <>
        <span aria-hidden="true" className={slots.side()} />
        <span>{children}</span>
        <span aria-hidden="true" className={slots.side()} />
      </>
    ) : undefined,
  });
}
