import type { ReactElement, ReactNode } from "react";

import { ChevronRightGlyph } from "../../primitives/icon/index.ts";
import type { Status } from "../../primitives/status/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { root, step, value } from "./trail.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * How one action went, as a short chain of steps: who asked, who approved, where it went and what
 * came back, each a few words, the last carrying how it ended.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", root(), props);
}

export type StepProps = PartProps<"span"> & {
  /** The quiet words before the step's own, such as "Asked by". */
  label?: ReactNode;
  /**
   * How the step ended, in that status's ink, such as `success` for "Mailer accepted it"; unset, in
   * the ink.
   */
  status?: Status;
};

/** One step of the trail, after a chevron from the one before. */
export function Step({ label, status, children, ...rest }: StepProps): ReactElement {
  const slots = step();
  return usePart("span", slots.root(), rest, {
    children: (
      <>
        <ChevronRightGlyph className={slots.chevron()} />
        <span>
          {label === undefined ? null : <span className={slots.label()}>{label} </span>}
          <span className={value({ status: status ?? "plain" })}>{children}</span>
        </span>
      </>
    ),
  });
}
